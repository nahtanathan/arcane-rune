import type { CSSProperties } from 'react';
import { GAME_VISUAL_CONFIG } from '../../config/gameVisualConfig';
import { useAssetStatus } from '../../hooks/useAssetStatus';

interface HudBetControlProps {
  readonly isPlaying: boolean;
  readonly onDecreaseBet: () => void;
  readonly onIncreaseBet: () => void;
  readonly layout: typeof GAME_VISUAL_CONFIG.layout.hud;
}

interface BetButtonProps {
  readonly label: string;
  readonly assetSrc: string;
  readonly disabled: boolean;
  readonly onClick: () => void;
  readonly style: CSSProperties;
}

function BetButton({ label, assetSrc, disabled, onClick, style }: BetButtonProps) {
  const assetStatus = useAssetStatus(assetSrc);
  const hasAsset = assetStatus === 'loaded';

  return (
    <button
      className={
        hasAsset
          ? 'hud-bet-button hud-surface hud-surface-has-asset'
          : 'hud-bet-button hud-surface'
      }
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      style={{
        ...style,
        backgroundImage: hasAsset ? `url(${assetSrc})` : undefined,
      }}
    >
      <span className="hud-fallback-label">{label}</span>
    </button>
  );
}

export function HudBetControl({
  isPlaying,
  onDecreaseBet,
  onIncreaseBet,
  layout,
}: HudBetControlProps) {
  const { assets } = GAME_VISUAL_CONFIG;

  return (
    <>
      <BetButton
        label="Bet Down"
        assetSrc={assets.ui.betMinus}
        disabled={isPlaying}
        onClick={onDecreaseBet}
        style={{
          left: layout.betMinus.x,
          top: layout.betMinus.y,
          width: layout.betMinus.width,
          height: layout.betMinus.height,
        }}
      />

      <BetButton
        label="Bet Up"
        assetSrc={assets.ui.betPlus}
        disabled={isPlaying}
        onClick={onIncreaseBet}
        style={{
          left: layout.betPlus.x,
          top: layout.betPlus.y,
          width: layout.betPlus.width,
          height: layout.betPlus.height,
        }}
      />
    </>
  );
}
