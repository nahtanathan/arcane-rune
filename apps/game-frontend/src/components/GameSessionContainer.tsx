import { useEffect, useMemo, useState } from 'react';
import type { SymbolId } from '../config/symbols';
import type { ExternalRoundPayload, GameRuntimeMode, SpinRequestInput } from '../game';
import { GameRuntimeHost } from './GameRuntimeHost';
import type { HudState } from './hud';

export interface GameSessionConfig {
  readonly balance: number;
  readonly minBet: number;
  readonly maxBet: number;
  readonly stepBet: number;
  readonly initialBet: number;
  readonly initialSpeed?: HudState['speed'];
  readonly autoplayActive?: boolean;
}

export interface GameSessionContainerProps {
  readonly mode?: GameRuntimeMode;
  readonly session: GameSessionConfig;
  readonly showPlacementGrid?: boolean;
  readonly externalPayload?: ExternalRoundPayload | null;
  readonly initialBoard?: readonly (readonly SymbolId[])[];
  readonly onSpinRequested?: (input: SpinRequestInput) => void;
  readonly onOpenMenu?: () => void;
  readonly onToggleVolume?: () => void;
  readonly volumeMuted?: boolean;
  readonly onSpinStart?: () => void;
  readonly onSpinStop?: () => void;
  readonly onReelLanding?: () => void;
  readonly onWin?: () => void;
  readonly onBonusTrigger?: () => void;
  /** Invoked after hosted round playback reaches `complete` (e.g. Stake Engine end-round). */
  readonly onRoundPlaybackSettled?: () => void | Promise<void>;
  /** Invoked when hosted playback fails or payload submission is rejected before/during play. */
  readonly onRoundPlaybackFailed?: () => void | Promise<void>;
  /** Blocks spin requests in external/stake modes while server-side settlement is pending. */
  readonly spinBlocked?: boolean;
  readonly spinBlockedReason?: string | null;
}

export function GameSessionContainer({
  mode = 'preview',
  session,
  showPlacementGrid = false,
  externalPayload = null,
  initialBoard,
  onSpinRequested,
  onOpenMenu,
  onToggleVolume,
  volumeMuted,
  onSpinStart,
  onSpinStop,
  onReelLanding,
  onWin,
  onBonusTrigger,
  onRoundPlaybackSettled,
  onRoundPlaybackFailed,
  spinBlocked = false,
  spinBlockedReason = null,
}: GameSessionContainerProps) {
  const [displayBet, setDisplayBet] = useState(session.initialBet);
  const [speed, setSpeed] = useState<HudState['speed']>(session.initialSpeed ?? 'normal');
  const [localVolumeMuted, setLocalVolumeMuted] = useState(false);
  const effectiveVolumeMuted = volumeMuted ?? localVolumeMuted;

  useEffect(() => {
    setDisplayBet(session.initialBet);
  }, [session.initialBet]);

  useEffect(() => {
    setSpeed(session.initialSpeed ?? 'normal');
  }, [session.initialSpeed]);

  const hudValues = useMemo<Omit<HudState, 'isPlaying'>>(
    () => ({
      balance: session.balance,
      bet: displayBet,
      minBet: session.minBet,
      maxBet: session.maxBet,
      stepBet: session.stepBet,
      volumeMuted: effectiveVolumeMuted,
      speed,
      autoplayActive: session.autoplayActive ?? false,
    }),
    [
      displayBet,
      session.autoplayActive,
      session.balance,
      session.maxBet,
      session.minBet,
      session.stepBet,
      effectiveVolumeMuted,
      speed,
    ],
  );

  const handleDecreaseBet = () => {
    setDisplayBet((currentBet) => Math.max(session.minBet, currentBet - session.stepBet));
  };

  const handleIncreaseBet = () => {
    setDisplayBet((currentBet) => Math.min(session.maxBet, currentBet + session.stepBet));
  };

  return (
    <GameRuntimeHost
      mode={mode}
      hudValues={hudValues}
      showPlacementGrid={showPlacementGrid}
      externalPayload={externalPayload}
      initialBoard={initialBoard}
      onSpinRequested={onSpinRequested}
      onOpenMenu={onOpenMenu ?? (() => {})}
      onToggleVolume={
        onToggleVolume ??
        (() => {
          setLocalVolumeMuted((current) => !current);
        })
      }
      onDecreaseBet={handleDecreaseBet}
      onIncreaseBet={handleIncreaseBet}
      onSpeedChange={setSpeed}
      onSpinStart={onSpinStart}
      onSpinStop={onSpinStop}
      onReelLanding={onReelLanding}
      onWin={onWin}
      onBonusTrigger={onBonusTrigger}
      onRoundPlaybackSettled={onRoundPlaybackSettled}
      onRoundPlaybackFailed={onRoundPlaybackFailed}
      spinBlocked={spinBlocked}
      spinBlockedReason={spinBlockedReason}
    />
  );
}
