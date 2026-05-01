import type { SymbolId } from '../config/symbols';
import {
  type ExternalRoundPayload,
  type GameRuntimeMode,
  type SpinRequestInput,
} from '../game';
import { ExternalGameShell } from './ExternalGameShell';
import { PreviewGameShell } from './PreviewGameShell';
import type { HudState } from './hud';

export interface GameRuntimeHostProps {
  readonly hudValues: Omit<HudState, 'isPlaying'>;
  readonly showPlacementGrid?: boolean;
  readonly mode?: GameRuntimeMode;
  readonly externalPayload?: ExternalRoundPayload | null;
  readonly initialBoard?: readonly (readonly SymbolId[])[];
  readonly onSpinRequested?: (input: SpinRequestInput) => void;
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
  readonly onRoundPlaybackSettled?: () => void | Promise<void>;
  readonly onRoundPlaybackFailed?: () => void | Promise<void>;
  readonly spinBlocked?: boolean;
  readonly spinBlockedReason?: string | null;
}

export function GameRuntimeHost({
  hudValues,
  showPlacementGrid = false,
  mode = 'preview',
  externalPayload = null,
  initialBoard,
  onSpinRequested,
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
  onRoundPlaybackSettled,
  onRoundPlaybackFailed,
  spinBlocked = false,
  spinBlockedReason = null,
}: GameRuntimeHostProps) {
  const sharedHudProps = {
    hudValues,
    showPlacementGrid,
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
  };

  if (mode === 'external' || mode === 'stake') {
    return (
      <ExternalGameShell
        {...sharedHudProps}
        telemetryMode={mode === 'stake' ? 'stake' : 'external'}
        externalPayload={externalPayload}
        initialBoard={initialBoard}
        onSpinRequested={onSpinRequested ?? (() => {})}
        onRoundPlaybackSettled={onRoundPlaybackSettled}
        onRoundPlaybackFailed={onRoundPlaybackFailed}
        spinBlocked={spinBlocked}
        spinBlockedReason={spinBlockedReason}
      />
    );
  }

  return <PreviewGameShell {...sharedHudProps} />;
}
