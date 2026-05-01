import { useCallback, useEffect, useRef, useState } from 'react';
import { GAME_VISUAL_CONFIG } from '../config/gameVisualConfig';
import { useAssetStatus } from '../hooks/useAssetStatus';
import { useGameRuntime } from '../hooks/useGameRuntime';
import type { GridPosition } from '../game';
import { roundEndBigWinGateKey } from '../game/bigWinGate';
import { trackEvent } from '../services/telemetry';
import { GameShell } from './GameShell';
import type { HudState } from './hud';

export interface PreviewGameShellProps {
  readonly hudValues: Omit<HudState, 'isPlaying'>;
  readonly showPlacementGrid?: boolean;
  readonly onOpenMenu: () => void;
  readonly onToggleVolume: () => void;
  readonly onDecreaseBet: () => void;
  readonly onIncreaseBet: () => void;
  readonly onSpeedChange: (speed: HudState['speed']) => void;
  readonly onSpinStart?: () => void;
  readonly onSpinStop?: () => void;
  readonly onReelLanding?: () => void;
  readonly onWin?: () => void;
  readonly onBonusTrigger?: () => void;
}

interface AutoplayState {
  readonly active: boolean;
  readonly remaining: number;
  readonly stopOnWin: boolean;
  readonly stopOnBonus: boolean;
}

export function PreviewGameShell({
  hudValues,
  showPlacementGrid = false,
  onOpenMenu,
  onToggleVolume,
  onDecreaseBet,
  onIncreaseBet,
  onSpeedChange,
  onSpinStart,
  onSpinStop,
  onReelLanding,
  onWin,
  onBonusTrigger,
}: PreviewGameShellProps) {
  const { assets, layout } = GAME_VISUAL_CONFIG;
  const { bigWinBetMultiple, bigWinDismissMs } = layout.animation;
  const backgroundStatus = useAssetStatus(assets.background.main);
  const frameStatus = useAssetStatus(assets.grid.frame);
  const runtime = useGameRuntime({
    mode: 'preview',
    speed: hudValues.speed,
    betAmount: hudValues.bet,
  });
  const [mockBalance, setMockBalance] = useState(hudValues.balance);
  const debitedRoundRef = useRef<string | null>(null);
  const creditedRoundRef = useRef<string | null>(null);

  useEffect(() => {
    setMockBalance(hudValues.balance);
  }, [hudValues.balance]);

  useEffect(() => {
    const vs = runtime.viewState;
    if (vs.lastEventType !== 'ROUND_START' || !vs.roundId) {
      return;
    }
    if (debitedRoundRef.current === vs.roundId) {
      return;
    }
    debitedRoundRef.current = vs.roundId;
    setMockBalance((b) => b - vs.betAmount);
  }, [runtime.viewState.betAmount, runtime.viewState.lastEventType, runtime.viewState.roundId]);

  useEffect(() => {
    const vs = runtime.viewState;
    if (vs.lastEventType !== 'ROUND_END' || !vs.roundId) {
      return;
    }
    if (creditedRoundRef.current === vs.roundId) {
      return;
    }
    creditedRoundRef.current = vs.roundId;
    setMockBalance((b) => b + vs.totalWinAmount);
  }, [runtime.viewState.lastEventType, runtime.viewState.roundId, runtime.viewState.totalWinAmount]);

  const spinGateUntilRef = useRef(0);
  const lastBigWinGateKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const vs = runtime.viewState;
    if (vs.lastEventType === 'ROUND_START') {
      lastBigWinGateKeyRef.current = null;
      spinGateUntilRef.current = 0;
      return;
    }
    const key = roundEndBigWinGateKey(vs, bigWinBetMultiple);
    if (!key) {
      return;
    }
    if (lastBigWinGateKeyRef.current === key) {
      return;
    }
    lastBigWinGateKeyRef.current = key;
    spinGateUntilRef.current = Date.now() + bigWinDismissMs;
  }, [
    bigWinBetMultiple,
    bigWinDismissMs,
    runtime.viewState.betAmount,
    runtime.viewState.lastEventType,
    runtime.viewState.roundId,
    runtime.viewState.totalWinAmount,
  ]);

  const hudState: HudState = {
    ...hudValues,
    balance: mockBalance,
    isPlaying: runtime.isPlaying,
    autoplayActive: hudValues.autoplayActive,
  };
  const [autoplay, setAutoplay] = useState<AutoplayState>({
    active: false,
    remaining: 0,
    stopOnWin: false,
    stopOnBonus: false,
  });
  const autoplayChainTimeoutRef = useRef<number | null>(null);
  const handleSpinRef = useRef<(fromAutoplay?: boolean) => void>(() => {});

  const clearAutoplayChainTimeout = useCallback(() => {
    if (autoplayChainTimeoutRef.current !== null) {
      window.clearTimeout(autoplayChainTimeoutRef.current);
      autoplayChainTimeoutRef.current = null;
    }
  }, []);

  const roundHadWinRef = useRef(false);
  const roundHadBonusRef = useRef(false);
  const winningPositions: readonly GridPosition[] = runtime.viewState.winningClusters.flatMap(
    (cluster) => cluster.positions,
  );
  const bonusTriggerPositions =
    runtime.viewState.lastEventType === 'BONUS_TRIGGER'
      ? runtime.viewState.highlightedPositions
      : [];
  const previousStatusRef = useRef(runtime.viewState.playbackStatus);
  const autoplayRef = useRef(autoplay);

  useEffect(() => {
    autoplayRef.current = autoplay;
  }, [autoplay]);

  useEffect(
    () => () => {
      clearAutoplayChainTimeout();
    },
    [clearAutoplayChainTimeout],
  );

  useEffect(() => {
    if (
      previousStatusRef.current === 'playing' &&
      runtime.viewState.playbackStatus !== 'playing'
    ) {
      onSpinStop?.();
      const currentAutoplay = autoplayRef.current;
      if (currentAutoplay.active) {
        const shouldStop =
          (currentAutoplay.stopOnWin && roundHadWinRef.current) ||
          (currentAutoplay.stopOnBonus && roundHadBonusRef.current);
        const nextRemaining = currentAutoplay.remaining - 1;
        if (shouldStop || nextRemaining <= 0) {
          setAutoplay({
            active: false,
            remaining: 0,
            stopOnWin: false,
            stopOnBonus: false,
          });
        } else {
          setAutoplay((prev) => ({ ...prev, remaining: nextRemaining }));
          clearAutoplayChainTimeout();
          const waitForBigWin = Math.max(0, spinGateUntilRef.current - Date.now());
          const delayMs = waitForBigWin > 0 ? waitForBigWin + 80 : 80;
          autoplayChainTimeoutRef.current = window.setTimeout(() => {
            autoplayChainTimeoutRef.current = null;
            handleSpinRef.current(true);
          }, delayMs);
        }
      }
    }
    previousStatusRef.current = runtime.viewState.playbackStatus;
  }, [clearAutoplayChainTimeout, onSpinStop, runtime.viewState.playbackStatus]);

  useEffect(() => {
    if (runtime.viewState.lastEventType === 'BOARD_REVEAL') {
      onReelLanding?.();
    }
    if (runtime.viewState.lastEventType === 'WIN_CALC') {
      roundHadWinRef.current = true;
      onWin?.();
    }
    if (runtime.viewState.lastEventType === 'BONUS_TRIGGER') {
      roundHadBonusRef.current = true;
      onBonusTrigger?.();
    }
  }, [onBonusTrigger, onReelLanding, onWin, runtime.viewState.lastEventType]);

  const handleSpin = (fromAutoplay = false) => {
    if (!fromAutoplay && autoplayRef.current.active) {
      clearAutoplayChainTimeout();
      setAutoplay({
        active: false,
        remaining: 0,
        stopOnWin: false,
        stopOnBonus: false,
      });
      trackEvent('autoplay_stopped', { mode: 'preview' });
      return;
    }

    if (Date.now() < spinGateUntilRef.current) {
      return;
    }

    clearAutoplayChainTimeout();
    roundHadWinRef.current = false;
    roundHadBonusRef.current = false;
    onSpinStart?.();
    trackEvent('spin_requested', { mode: 'preview', bet: hudValues.bet });
    runtime.spin();
  };

  handleSpinRef.current = handleSpin;

  const handleStartAutoplay = (
    spins: number,
    options: { readonly stopOnWin: boolean; readonly stopOnBonus: boolean },
  ) => {
    const normalizedSpins = Math.max(1, Math.floor(spins));
    setAutoplay({
      active: true,
      remaining: normalizedSpins,
      stopOnWin: options.stopOnWin,
      stopOnBonus: options.stopOnBonus,
    });
    if (!runtime.isPlaying) {
      const wait = Math.max(0, spinGateUntilRef.current - Date.now());
      if (wait > 0) {
        clearAutoplayChainTimeout();
        autoplayChainTimeoutRef.current = window.setTimeout(() => {
          autoplayChainTimeoutRef.current = null;
          handleSpin(true);
        }, wait);
      } else {
        handleSpin(true);
      }
    }
  };

  const effectiveHudState: HudState = {
    ...hudState,
    autoplayActive: autoplay.active,
    autoplayRemaining: autoplay.remaining,
  };

  return (
    <GameShell
      hudState={effectiveHudState}
      showPlacementGrid={showPlacementGrid}
      board={runtime.displayBoard}
      highlightedPositions={runtime.viewState.highlightedPositions}
      activeWilds={runtime.viewState.activeWilds}
      winningPositions={winningPositions}
      bonusTriggerPositions={bonusTriggerPositions}
      showWildExpandFx={runtime.viewState.lastEventType === 'VS_WILD_EXPAND'}
      showMultiplierFx={runtime.viewState.lastEventType === 'MULTIPLIER_UPDATE'}
      multiplier={runtime.viewState.multiplier}
      bonusShellState={{
        active:
          runtime.viewState.lastEventType === 'BONUS_TRIGGER' ||
          runtime.viewState.freeSpinsAwarded > 0 ||
          runtime.viewState.bonusSpinsRemaining > 0,
        awarded: runtime.viewState.freeSpinsAwarded,
        remaining: runtime.viewState.bonusSpinsRemaining,
        spinIndex: runtime.viewState.bonusSpinIndex,
        lastEventType: runtime.viewState.lastEventType,
      }}
      playbackErrorMessage={runtime.viewState.errorMessage}
      isSpinAnimating={runtime.isSpinAnimating}
      spinningColumns={runtime.spinningColumns}
      droppingColumns={runtime.droppingColumns}
      tumblingPositions={runtime.tumblingPositions}
      tumbleMotion={runtime.tumbleMotion}
      spinDurationMs={runtime.spinDurationMs}
      hasBackgroundAsset={backgroundStatus === 'loaded'}
      hasFrameAsset={frameStatus === 'loaded'}
      showMothFx={
        hudValues.speed !== 'super' &&
        (runtime.isSpinAnimating || runtime.viewState.lastEventType === 'BONUS_TRIGGER')
      }
      onOpenMenu={onOpenMenu}
      onToggleVolume={onToggleVolume}
      onDecreaseBet={onDecreaseBet}
      onIncreaseBet={onIncreaseBet}
      onSpin={handleSpin}
      onStartAutoplay={handleStartAutoplay}
      onSpeedChange={onSpeedChange}
      onBonusIntroContinue={runtime.continueBonusIntro}
      winOverlay={{
        roundId: runtime.viewState.roundId,
        betAmount: runtime.viewState.betAmount,
        totalWinAmount: runtime.viewState.totalWinAmount,
        winAmount: runtime.viewState.winAmount,
        bonusSpinIndex: runtime.viewState.bonusSpinIndex,
        bonusSpinsRemaining: runtime.viewState.bonusSpinsRemaining,
        lastEventType: runtime.viewState.lastEventType,
      }}
    />
  );
}
