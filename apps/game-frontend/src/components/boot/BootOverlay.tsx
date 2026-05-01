import './BootOverlay.css';
import { ENTRY_ASSETS } from '../../config/entryAssets';

export interface BootOverlayProps {
  readonly loaded: number;
  readonly total: number;
  readonly phase: 'preloading' | 'failed';
  readonly failedAssets: readonly string[];
  readonly onRetry: () => void;
}

export function BootOverlay({ loaded, total, phase, failedAssets, onRetry }: BootOverlayProps) {
  const progress = total === 0 ? 0 : Math.round((loaded / total) * 100);
  const isFailed = phase === 'failed';

  return (
    <div className="boot-overlay" role="status" aria-live="polite">
      <img
        className="boot-overlay-bg"
        src={ENTRY_ASSETS.loading.background}
        alt=""
        aria-hidden="true"
        draggable={false}
      />
      <div className="boot-overlay-card">
        <div className="boot-overlay-title-row">
          <img
            className="boot-overlay-title-logo"
            src={ENTRY_ASSETS.loading.logo}
            alt=""
            aria-hidden="true"
            draggable={false}
          />
          <h1 className="boot-overlay-title">Arcane Rune</h1>
        </div>
        <p className="boot-overlay-subtitle">
          {isFailed ? 'Asset loading failed. Please retry.' : 'Loading game assets...'}
        </p>
        <div className="boot-overlay-spinner">
          <img
            className="boot-overlay-spinner-frame"
            src={ENTRY_ASSETS.loading.spinnerFrame}
            alt=""
            aria-hidden="true"
            draggable={false}
          />
        </div>
        <div className="boot-overlay-progress">
          <div className="boot-overlay-progress-bar" style={{ width: `${progress}%` }} />
        </div>
        <div className="boot-overlay-progress-text">
          {loaded}/{total} ({progress}%)
        </div>
        {isFailed ? (
          <>
            <div className="boot-overlay-failure">Failed assets: {failedAssets.length}</div>
            <button type="button" className="boot-overlay-button" onClick={onRetry}>
              Retry
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
