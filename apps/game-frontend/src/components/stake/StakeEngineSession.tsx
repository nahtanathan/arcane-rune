import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ExternalRoundPayload, SpinRequestInput } from '../../game';
import { validateExternalRoundPayload } from '../../game';
import {
  StakeWalletClient,
  StakeWalletError,
  buildGameSessionFromWallet,
  mapStakePlayResponseToExternalPayload,
  type StakeLaunchContext,
} from '../../services/stakeEngine';
import { trackRoundEvent } from '../../services/telemetry';
import { GameSessionContainer, type GameSessionConfig } from '../GameSessionContainer';

export interface StakeEngineSessionProps {
  readonly launch: StakeLaunchContext;
  readonly showPlacementGrid?: boolean;
  readonly volumeMuted?: boolean;
  readonly onToggleVolume?: () => void;
  readonly onSpinStart?: () => void;
  readonly onSpinStop?: () => void;
  readonly onReelLanding?: () => void;
  readonly onWin?: () => void;
  readonly onBonusTrigger?: () => void;
}

type SessionPhase = 'loading' | 'ready' | 'fatal';
type StakeRoundPhase =
  | 'idle'
  | 'spin_requested'
  | 'payload_accepted'
  | 'playback_settling'
  | 'round_closed'
  | 'round_error'
  | 'settlement_failed';

interface StakeRoundLifecycle {
  readonly phase: StakeRoundPhase;
  readonly roundId: string | null;
  readonly endRoundAttempts: number;
  readonly lastError: string | null;
}

const END_ROUND_TIMEOUT_MS = 7_000;
const END_ROUND_MAX_ATTEMPTS = 2;
const END_ROUND_RETRY_DELAY_MS = 350;

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof StakeWalletError) {
    return `${error.code}: ${error.message}`;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return await Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      window.setTimeout(() => reject(new Error(`Timed out after ${timeoutMs}ms.`)), timeoutMs);
    }),
  ]);
}

export function StakeEngineSession({
  launch,
  showPlacementGrid = false,
  volumeMuted,
  onToggleVolume,
  onSpinStart,
  onSpinStop,
  onReelLanding,
  onWin,
  onBonusTrigger,
}: StakeEngineSessionProps) {
  const client = useMemo(() => new StakeWalletClient(launch.rgsBaseUrl), [launch.rgsBaseUrl]);

  const [phase, setPhase] = useState<SessionPhase>('loading');
  const [fatalMessage, setFatalMessage] = useState<string | null>(null);
  const [session, setSession] = useState<GameSessionConfig | null>(null);
  const [externalPayload, setExternalPayload] = useState<ExternalRoundPayload | null>(null);
  const [roundLifecycle, setRoundLifecycle] = useState<StakeRoundLifecycle>({
    phase: 'idle',
    roundId: null,
    endRoundAttempts: 0,
    lastError: null,
  });

  const spinBarrierRef = useRef(false);
  const awaitingEndRoundRef = useRef(false);
  const settleInFlightRef = useRef(false);
  const activeRoundIdRef = useRef<string | null>(null);
  const spinRequestIdRef = useRef(0);

  const authenticate = useCallback(async () => {
    setPhase('loading');
    setFatalMessage(null);
    try {
      const auth = await client.authenticate({
        sessionID: launch.sessionId,
        language: launch.language,
      });
      setSession(buildGameSessionFromWallet(auth));
      setPhase('ready');
      setRoundLifecycle({
        phase: 'idle',
        roundId: null,
        endRoundAttempts: 0,
        lastError: null,
      });
      trackRoundEvent('stake_authenticate_ok', {
        mode: 'stake',
        sessionId: launch.sessionId,
        phase: 'auth_ready',
      });
    } catch (error: unknown) {
      const message = getErrorMessage(error, 'Authenticate failed.');
      setFatalMessage(message);
      setPhase('fatal');
      trackRoundEvent('stake_authenticate_failed', {
        mode: 'stake',
        sessionId: launch.sessionId,
        phase: 'auth_failed',
        reason: message,
      });
    }
  }, [client, launch.language, launch.sessionId]);

  useEffect(() => {
    void authenticate();
  }, [authenticate]);

  const settleRoundOnServer = useCallback(
    async (playbackResult: 'complete' | 'failed') => {
      if (!awaitingEndRoundRef.current || settleInFlightRef.current) {
        return;
      }
      awaitingEndRoundRef.current = false;
      settleInFlightRef.current = true;
      const roundId = activeRoundIdRef.current;
      const startedAt = performance.now();
      setRoundLifecycle((prev) => ({
        ...prev,
        phase: 'playback_settling',
        roundId,
        endRoundAttempts: 0,
      }));

      let attempts = 0;
      let lastMessage = 'End-round failed.';
      while (attempts < END_ROUND_MAX_ATTEMPTS) {
        attempts += 1;
        try {
          const end = await withTimeout(
            client.endRound({ sessionID: launch.sessionId }),
            END_ROUND_TIMEOUT_MS,
          );
          setSession((previous) =>
            previous ? { ...previous, balance: end.balance.amount } : previous,
          );
          setRoundLifecycle({
            phase: 'round_closed',
            roundId,
            endRoundAttempts: attempts,
            lastError: null,
          });
          trackRoundEvent('stake_end_round_ok', {
            mode: 'stake',
            sessionId: launch.sessionId,
            roundId,
            phase: 'round_closed',
            playbackResult,
            attempts,
            latencyMs: Math.round(performance.now() - startedAt),
          });
          activeRoundIdRef.current = null;
          setExternalPayload(null);
          spinBarrierRef.current = false;
          settleInFlightRef.current = false;
          return;
        } catch (error: unknown) {
          lastMessage = getErrorMessage(error, 'End-round failed.');
          setRoundLifecycle({
            phase: 'playback_settling',
            roundId,
            endRoundAttempts: attempts,
            lastError: lastMessage,
          });
          if (attempts < END_ROUND_MAX_ATTEMPTS) {
            await delay(END_ROUND_RETRY_DELAY_MS);
          }
        }
      }

      setRoundLifecycle({
        phase: 'settlement_failed',
        roundId,
        endRoundAttempts: attempts,
        lastError: lastMessage,
      });
      trackRoundEvent('stake_end_round_failed', {
        mode: 'stake',
        sessionId: launch.sessionId,
        roundId,
        phase: 'round_settlement_failed',
        playbackResult,
        attempts,
        latencyMs: Math.round(performance.now() - startedAt),
        reason: lastMessage,
      });
      setExternalPayload(null);
      settleInFlightRef.current = false;
    },
    [client, launch.sessionId],
  );

  const handleSpinRequested = useCallback(
    async (input: SpinRequestInput) => {
      if (spinBarrierRef.current || phase !== 'ready') {
        return;
      }
      const requestId = spinRequestIdRef.current + 1;
      spinRequestIdRef.current = requestId;
      spinBarrierRef.current = true;
      setRoundLifecycle({
        phase: 'spin_requested',
        roundId: null,
        endRoundAttempts: 0,
        lastError: null,
      });
      const startedAt = performance.now();
      try {
        const playBody = await client.play({
          sessionID: launch.sessionId,
          amount: input.betAmount,
          mode: launch.playMode,
          currency: launch.currency ?? undefined,
        });
        if (requestId !== spinRequestIdRef.current) {
          return;
        }
        setSession((previous) =>
          previous ? { ...previous, balance: playBody.balance.amount } : previous,
        );

        const mapped = mapStakePlayResponseToExternalPayload(playBody, {
          betAmount: input.betAmount,
        });
        if (!mapped) {
          throw new Error(
            'RGS /wallet/play response did not contain round.events (or nested state.events) for this frontend.',
          );
        }
        const validation = validateExternalRoundPayload(mapped);
        if (!validation.ok) {
          throw new Error(validation.message);
        }

        activeRoundIdRef.current = mapped.roundId;
        awaitingEndRoundRef.current = true;
        setExternalPayload(mapped);
        setRoundLifecycle({
          phase: 'payload_accepted',
          roundId: mapped.roundId,
          endRoundAttempts: 0,
          lastError: null,
        });
        trackRoundEvent('stake_play_ok', {
          mode: 'stake',
          sessionId: launch.sessionId,
          roundId: mapped.roundId,
          phase: 'payload_accepted',
          latencyMs: Math.round(performance.now() - startedAt),
        });
      } catch (error: unknown) {
        const message = getErrorMessage(error, 'Play failed.');
        setRoundLifecycle({
          phase: 'round_error',
          roundId: null,
          endRoundAttempts: 0,
          lastError: message,
        });
        trackRoundEvent('stake_play_failed', {
          mode: 'stake',
          sessionId: launch.sessionId,
          phase: 'play_failed',
          latencyMs: Math.round(performance.now() - startedAt),
          reason: message,
        });
        spinBarrierRef.current = false;
      }
    },
    [client, launch.currency, launch.playMode, launch.sessionId, phase],
  );

  const handlePlaybackSettled = useCallback(async () => {
    await settleRoundOnServer('complete');
  }, [settleRoundOnServer]);

  const handlePlaybackFailed = useCallback(() => {
    void settleRoundOnServer('failed');
  }, [settleRoundOnServer]);

  const handleRetrySettlement = useCallback(() => {
    if (roundLifecycle.phase !== 'settlement_failed') {
      return;
    }
    awaitingEndRoundRef.current = true;
    void settleRoundOnServer('failed');
  }, [roundLifecycle.phase, settleRoundOnServer]);

  const spinBlocked = phase !== 'ready' || spinBarrierRef.current || settleInFlightRef.current;
  const spinBlockedReason =
    roundLifecycle.phase === 'settlement_failed'
      ? 'Waiting for /wallet/end-round to succeed.'
      : spinBlocked
        ? 'Round is still settling.'
        : null;

  if (phase === 'fatal' && fatalMessage) {
    return (
      <section
        style={{
          margin: '2rem auto',
          maxWidth: 520,
          padding: '1.5rem',
          fontFamily: 'system-ui, sans-serif',
          color: '#f5f5f5',
          background: 'rgba(0,0,0,0.55)',
          borderRadius: 12,
        }}
      >
        <h1 style={{ marginTop: 0, fontSize: '1.25rem' }}>Stake Engine session error</h1>
        <p style={{ lineHeight: 1.5 }}>{fatalMessage}</p>
        <button
          type="button"
          style={{ marginTop: 12, padding: '0.5rem 1rem', cursor: 'pointer' }}
          onClick={() => void authenticate()}
        >
          Retry authenticate
        </button>
      </section>
    );
  }

  if (phase === 'loading') {
    return (
      <p style={{ margin: '2rem', fontFamily: 'system-ui, sans-serif', color: '#eee' }}>
        Connecting to Stake Engine…
      </p>
    );
  }

  if (!session) {
    return (
      <p style={{ margin: '2rem', fontFamily: 'system-ui, sans-serif', color: '#eee' }}>
        Connecting to Stake Engine…
      </p>
    );
  }

  return (
    <>
      {roundLifecycle.lastError ? (
        <section
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            right: 20,
            top: 20,
            zIndex: 24,
            maxWidth: 420,
            padding: '0.75rem 0.9rem',
            borderRadius: 12,
            border: '2px solid rgba(251, 191, 36, 0.7)',
            background: 'rgba(14, 10, 20, 0.92)',
            color: '#f9fafb',
            fontFamily: 'system-ui, sans-serif',
            fontSize: '0.84rem',
            lineHeight: 1.35,
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: 4 }}>
            {roundLifecycle.phase === 'settlement_failed'
              ? 'Round settlement failed'
              : 'Stake session warning'}
          </div>
          <div>{roundLifecycle.lastError}</div>
          {roundLifecycle.phase === 'settlement_failed' ? (
            <button
              type="button"
              style={{
                marginTop: 8,
                padding: '0.4rem 0.7rem',
                cursor: 'pointer',
              }}
              onClick={handleRetrySettlement}
            >
              Retry end-round
            </button>
          ) : null}
        </section>
      ) : null}
      <GameSessionContainer
        mode="stake"
        session={session}
        showPlacementGrid={showPlacementGrid}
        externalPayload={externalPayload}
        onSpinRequested={handleSpinRequested}
        volumeMuted={volumeMuted}
        onToggleVolume={onToggleVolume}
        onSpinStart={onSpinStart}
        onSpinStop={onSpinStop}
        onReelLanding={onReelLanding}
        onWin={onWin}
        onBonusTrigger={onBonusTrigger}
        onRoundPlaybackSettled={handlePlaybackSettled}
        onRoundPlaybackFailed={handlePlaybackFailed}
        spinBlocked={spinBlocked}
        spinBlockedReason={spinBlockedReason}
      />
    </>
  );
}
