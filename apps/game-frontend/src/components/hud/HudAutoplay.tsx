import { useState } from 'react';
import { GAME_VISUAL_CONFIG } from '../../config/gameVisualConfig';
import { useAssetStatus } from '../../hooks/useAssetStatus';

interface HudAutoplayProps {
  readonly autoplayActive: boolean;
  readonly autoplayRemaining?: number;
  readonly layout: typeof GAME_VISUAL_CONFIG.layout.hud;
  readonly onStartAutoplay: (
    spins: number,
    options: { readonly stopOnWin: boolean; readonly stopOnBonus: boolean },
  ) => void;
}

const AUTOPLAY_OPTIONS = [10, 25, 50, 100] as const;

export function HudAutoplay({
  autoplayActive,
  autoplayRemaining,
  layout,
  onStartAutoplay,
}: HudAutoplayProps) {
  const { assets } = GAME_VISUAL_CONFIG;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSpins, setSelectedSpins] = useState<(typeof AUTOPLAY_OPTIONS)[number]>(25);
  const [stopOnWin, setStopOnWin] = useState(false);
  const [stopOnBonus, setStopOnBonus] = useState(false);
  const buttonStatus = useAssetStatus(assets.ui.autoplay);
  const modalStatus = useAssetStatus(assets.ui.autoplayModal);
  const hasButtonAsset = buttonStatus === 'loaded';
  const hasModalAsset = modalStatus === 'loaded';
  const configuredSummary =
    autoplayActive && typeof autoplayRemaining === 'number'
      ? `AUTO x${Math.max(0, autoplayRemaining)}`
      : `${selectedSpins} spins`;

  return (
    <>
      <button
        className={
          hasButtonAsset
            ? `hud-autoplay-button hud-surface hud-surface-has-asset${autoplayActive ? ' hud-autoplay-button-active' : ''}`
            : `hud-autoplay-button hud-surface${autoplayActive ? ' hud-autoplay-button-active' : ''}`
        }
        type="button"
        aria-expanded={isModalOpen}
        aria-label={
          autoplayActive && typeof autoplayRemaining === 'number'
            ? `Autoplay active, ${Math.max(0, autoplayRemaining)} spins remaining`
            : 'Autoplay'
        }
        onClick={() => setIsModalOpen((open) => !open)}
        style={{
          left: layout.autoplayButton.x,
          top: layout.autoplayButton.y,
          width: layout.autoplayButton.width,
          height: layout.autoplayButton.height,
          backgroundImage: hasButtonAsset ? `url(${assets.ui.autoplay})` : undefined,
        }}
      >
        <span className="hud-autoplay-title">Autoplay</span>
        <span className="hud-autoplay-subtitle">{configuredSummary}</span>
      </button>

      {isModalOpen ? (
        <div
          className={
            hasModalAsset
              ? 'hud-autoplay-modal hud-surface hud-surface-has-asset'
              : 'hud-autoplay-modal hud-surface'
          }
          style={{
            left: layout.autoplayModal.x,
            top: layout.autoplayModal.y,
            width: layout.autoplayModal.width,
            height: layout.autoplayModal.height,
            backgroundImage: hasModalAsset ? `url(${assets.ui.autoplayModal})` : undefined,
          }}
        >
          <div className="hud-autoplay-modal-header">
            <span className="hud-panel-title">Autoplay</span>
            <button
              className="hud-modal-close"
              type="button"
              aria-label="Close autoplay"
              onClick={() => setIsModalOpen(false)}
            >
              Close
            </button>
          </div>

          <div className="hud-autoplay-modal-content">
            <div className="hud-autoplay-options">
              {AUTOPLAY_OPTIONS.map((option) => (
                <button
                  key={option}
                  className={
                    option === selectedSpins
                      ? 'hud-autoplay-option hud-autoplay-option-active'
                      : 'hud-autoplay-option'
                  }
                  type="button"
                  onClick={() => setSelectedSpins(option)}
                >
                  {option} spins
                </button>
              ))}
            </div>

            <div className="hud-autoplay-toggles" role="group" aria-label="Autoplay stop conditions">
              <label className="hud-toggle">
                <input
                  type="checkbox"
                  checked={stopOnWin}
                  onChange={(event) => setStopOnWin(event.target.checked)}
                />
                <span>Stop on win</span>
              </label>
              <label className="hud-toggle">
                <input
                  type="checkbox"
                  checked={stopOnBonus}
                  onChange={(event) => setStopOnBonus(event.target.checked)}
                />
                <span>Stop on bonus</span>
              </label>
            </div>

            <button
              className="hud-autoplay-start"
              type="button"
              onClick={() => {
                onStartAutoplay(selectedSpins, { stopOnWin, stopOnBonus });
                setIsModalOpen(false);
              }}
            >
              Start Autoplay
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
