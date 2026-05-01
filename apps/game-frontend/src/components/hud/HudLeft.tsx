import type { CSSProperties } from 'react';
import { GAME_VISUAL_CONFIG } from '../../config/gameVisualConfig';
import { useAssetStatus } from '../../hooks/useAssetStatus';
import { formatMoneyUnits } from './Hud';

interface HudLeftProps {
  readonly balance: number;
  readonly bet: number;
  readonly volumeMuted: boolean;
  readonly onOpenMenu: () => void;
  readonly onToggleVolume: () => void;
  readonly layout: typeof GAME_VISUAL_CONFIG.layout.hud;
}

interface IconButtonProps {
  readonly label: string;
  readonly assetSrc: string;
  readonly onClick: () => void;
  readonly style: CSSProperties;
}

interface InfoPanelProps {
  readonly title: string;
  readonly value: string;
  readonly assetSrc: string;
  readonly style: CSSProperties;
}

function IconButton({ label, assetSrc, onClick, style }: IconButtonProps) {
  const assetStatus = useAssetStatus(assetSrc);
  const hasAsset = assetStatus === 'loaded';

  return (
    <button
      className={hasAsset ? 'hud-icon-button hud-surface hud-surface-has-asset' : 'hud-icon-button hud-surface'}
      type="button"
      aria-label={label}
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

function InfoPanel({ title, value, assetSrc, style }: InfoPanelProps) {
  const assetStatus = useAssetStatus(assetSrc);
  const hasAsset = assetStatus === 'loaded';

  return (
    <div
      className={hasAsset ? 'hud-info-panel hud-surface hud-surface-has-asset' : 'hud-info-panel hud-surface'}
      style={{
        ...style,
        backgroundImage: hasAsset ? `url(${assetSrc})` : undefined,
      }}
    >
      <span className="hud-panel-title">{title}</span>
      <strong className="hud-panel-value">{value}</strong>
    </div>
  );
}

export function HudLeft({
  balance,
  bet,
  volumeMuted,
  onOpenMenu,
  onToggleVolume,
  layout,
}: HudLeftProps) {
  const { assets } = GAME_VISUAL_CONFIG;

  return (
    <>
      <IconButton
        label="Menu"
        assetSrc={assets.ui.menu}
        onClick={onOpenMenu}
        style={{
          left: layout.menuButton.x,
          top: layout.menuButton.y,
          width: layout.menuButton.width,
          height: layout.menuButton.height,
        }}
      />

      <IconButton
        label={volumeMuted ? 'Unmute' : 'Volume'}
        assetSrc={volumeMuted ? assets.ui.volumeMuted : assets.ui.volume}
        onClick={onToggleVolume}
        style={{
          left: layout.volumeButton.x,
          top: layout.volumeButton.y,
          width: layout.volumeButton.width,
          height: layout.volumeButton.height,
        }}
      />

      <InfoPanel
        title="Balance"
        value={formatMoneyUnits(balance)}
        assetSrc={assets.ui.balancePanel}
        style={{
          left: layout.balancePanel.x,
          top: layout.balancePanel.y,
          width: layout.balancePanel.width,
          height: layout.balancePanel.height,
        }}
      />

      <InfoPanel
        title="Bet"
        value={formatMoneyUnits(bet)}
        assetSrc={assets.ui.betPanel}
        style={{
          left: layout.betPanel.x,
          top: layout.betPanel.y,
          width: layout.betPanel.width,
          height: layout.betPanel.height,
        }}
      />
    </>
  );
}
