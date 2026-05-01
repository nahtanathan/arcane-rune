import type { CSSProperties } from 'react';
import { GAME_VISUAL_CONFIG } from '../../config/gameVisualConfig';
import type { HudSpeedMode } from '../../game/hudTypes';
import { useAssetStatus } from '../../hooks/useAssetStatus';

interface HudSpeedProps {
  readonly speed: HudSpeedMode;
  readonly onSpeedChange: (speed: HudSpeedMode) => void;
  readonly layout: typeof GAME_VISUAL_CONFIG.layout.hud;
}

interface SpeedOption {
  readonly mode: HudSpeedMode;
  readonly label: string;
  readonly assetSrc: string;
}

function SpeedButton({
  option,
  isActive,
  onClick,
  style,
}: {
  readonly option: SpeedOption;
  readonly isActive: boolean;
  readonly onClick: () => void;
  readonly style: CSSProperties;
}) {
  const assetStatus = useAssetStatus(option.assetSrc);
  const hasAsset = assetStatus === 'loaded';

  return (
    <button
      className={
        hasAsset
          ? `hud-speed-button hud-surface hud-surface-has-asset${isActive ? ' hud-speed-button-active' : ''}`
          : `hud-speed-button hud-surface${isActive ? ' hud-speed-button-active' : ''}`
      }
      type="button"
      aria-pressed={isActive}
      onClick={onClick}
      style={{
        ...style,
        backgroundImage: hasAsset ? `url(${option.assetSrc})` : undefined,
      }}
    >
      <span className="hud-speed-label">{option.label}</span>
    </button>
  );
}

export function HudSpeed({ speed, onSpeedChange, layout }: HudSpeedProps) {
  const { assets } = GAME_VISUAL_CONFIG;
  const options: readonly SpeedOption[] = [
    { mode: 'normal', label: 'Normal', assetSrc: assets.ui.speedNormal },
    { mode: 'turbo', label: 'Turbo', assetSrc: assets.ui.speedTurbo },
    { mode: 'super', label: 'Super', assetSrc: assets.ui.speedSuper },
  ];

  return (
    <div
      className="hud-speed-group"
      style={{
        left: layout.speedSelector.x,
        top: layout.speedSelector.y,
        width: layout.speedSelector.width,
        height: layout.speedSelector.height,
        gap: layout.speedSelector.gap,
      }}
    >
      {options.map((option) => (
        <SpeedButton
          key={option.mode}
          option={option}
          isActive={speed === option.mode}
          onClick={() => onSpeedChange(option.mode)}
          style={{
            width: layout.speedSelector.buttonWidth,
            height: layout.speedSelector.height,
          }}
        />
      ))}
    </div>
  );
}
