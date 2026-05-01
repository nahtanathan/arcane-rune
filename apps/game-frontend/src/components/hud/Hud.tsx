import { GAME_VISUAL_CONFIG } from '../../config/gameVisualConfig';
import type { HudSpeedMode } from '../../game/hudTypes';
import { HudAutoplay } from './HudAutoplay';
import { HudBetControl } from './HudBetControl';
import './Hud.css';
import { HudLeft } from './HudLeft';
import { HudSpeed } from './HudSpeed';
import { HudSpin } from './HudSpin';
export type { HudSpeedMode } from '../../game/hudTypes';

export interface HudState {
  readonly balance: number;
  readonly bet: number;
  readonly minBet: number;
  readonly maxBet: number;
  readonly stepBet: number;
  readonly isPlaying: boolean;
  readonly volumeMuted: boolean;
  readonly speed: HudSpeedMode;
  readonly autoplayActive: boolean;
  readonly autoplayRemaining?: number;
}

export interface HudProps {
  readonly state: HudState;
  readonly onOpenMenu: () => void;
  readonly onToggleVolume: () => void;
  readonly onDecreaseBet: () => void;
  readonly onIncreaseBet: () => void;
  readonly onSpin: () => void;
  readonly onStartAutoplay: (
    spins: number,
    options: { readonly stopOnWin: boolean; readonly stopOnBonus: boolean },
  ) => void;
  readonly onSpeedChange: (speed: HudSpeedMode) => void;
}

export function formatMoneyUnits(amount: number): string {
  return (amount / 1_000_000).toFixed(2);
}

export function Hud({
  state,
  onOpenMenu,
  onToggleVolume,
  onDecreaseBet,
  onIncreaseBet,
  onSpin,
  onStartAutoplay,
  onSpeedChange,
}: HudProps) {
  const { layout } = GAME_VISUAL_CONFIG;

  return (
    <section className="universal-hud" aria-label="Universal HUD">
      <HudLeft
        balance={state.balance}
        bet={state.bet}
        volumeMuted={state.volumeMuted}
        onOpenMenu={onOpenMenu}
        onToggleVolume={onToggleVolume}
        layout={layout.hud}
      />

      <HudBetControl
        isPlaying={state.isPlaying}
        onDecreaseBet={onDecreaseBet}
        onIncreaseBet={onIncreaseBet}
        layout={layout.hud}
      />

      <HudSpin
        isPlaying={state.isPlaying}
        autoplayActive={state.autoplayActive}
        autoplayRemaining={state.autoplayRemaining}
        onSpin={onSpin}
        layout={layout.hud}
      />

      <HudSpeed
        speed={state.speed}
        onSpeedChange={onSpeedChange}
        layout={layout.hud}
      />

      <HudAutoplay
        autoplayActive={state.autoplayActive}
        autoplayRemaining={state.autoplayRemaining}
        layout={layout.hud}
        onStartAutoplay={onStartAutoplay}
      />
    </section>
  );
}
