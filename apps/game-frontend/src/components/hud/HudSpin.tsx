import { GAME_VISUAL_CONFIG } from '../../config/gameVisualConfig';
import { useAssetStatus } from '../../hooks/useAssetStatus';

interface HudSpinProps {
  readonly isPlaying: boolean;
  readonly autoplayActive: boolean;
  readonly autoplayRemaining?: number;
  readonly onSpin: () => void;
  readonly layout: typeof GAME_VISUAL_CONFIG.layout.hud;
}

export function HudSpin({
  isPlaying,
  autoplayActive,
  autoplayRemaining,
  onSpin,
  layout,
}: HudSpinProps) {
  const { assets } = GAME_VISUAL_CONFIG;
  const stopMode = autoplayActive;
  const spinStopStatus = useAssetStatus(assets.ui.spinStop);
  const spinDisabledStatus = useAssetStatus(assets.ui.spinDisabled);
  const spinDefaultStatus = useAssetStatus(assets.ui.spin);

  const assetSrc = stopMode
    ? spinStopStatus === 'loaded'
      ? assets.ui.spinStop
      : assets.ui.spin
    : isPlaying
      ? assets.ui.spinDisabled
      : assets.ui.spin;

  const hasAsset = stopMode
    ? spinStopStatus === 'loaded' || spinDefaultStatus === 'loaded'
    : isPlaying
      ? spinDisabledStatus === 'loaded'
      : spinDefaultStatus === 'loaded';

  const stopFallbackClass =
    stopMode && spinStopStatus !== 'loaded' && spinDefaultStatus === 'loaded'
      ? ' hud-spin-button--stop-fallback'
      : '';
  const autoplayStopClass = stopMode ? ' hud-spin-button--autoplay-stop' : '';

  const showAutoplayCount =
    stopMode && typeof autoplayRemaining === 'number' && autoplayRemaining >= 0;

  return (
    <button
      className={
        hasAsset
          ? `hud-spin-button hud-surface hud-surface-has-asset${autoplayStopClass}${stopFallbackClass}`
          : `hud-spin-button hud-surface${autoplayStopClass}${stopFallbackClass}`
      }
      type="button"
      aria-label={
        stopMode
          ? typeof autoplayRemaining === 'number'
            ? `Stop autoplay, ${autoplayRemaining} spins left`
            : 'Stop autoplay'
          : 'Spin'
      }
      disabled={isPlaying && !autoplayActive}
      onClick={onSpin}
      style={{
        left: layout.spinButton.x,
        top: layout.spinButton.y,
        width: layout.spinButton.width,
        height: layout.spinButton.height,
        backgroundImage: hasAsset ? `url(${assetSrc})` : undefined,
      }}
    >
      {stopMode ? (
        showAutoplayCount ? (
          <>
            <span className="hud-spin-autoplay-count" aria-hidden="true">
              {autoplayRemaining}
            </span>
            <span className="hud-spin-autoplay-sublabel">left</span>
          </>
        ) : (
          <>
            <span className="hud-spin-title">Stop</span>
            <span className="hud-spin-subtitle">Autoplay</span>
          </>
        )
      ) : (
        <>
          <span className="hud-spin-title">{isPlaying ? 'Spinning' : 'Spin'}</span>
          <span className="hud-spin-subtitle">
            {isPlaying ? 'Preview Locked' : 'Preview Only'}
          </span>
        </>
      )}
    </button>
  );
}
