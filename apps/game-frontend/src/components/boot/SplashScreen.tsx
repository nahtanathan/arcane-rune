import { useEffect, useMemo, useState } from 'react';
import { ENTRY_ASSETS } from '../../config/entryAssets';
import { trackEvent } from '../../services/telemetry';
import './SplashScreen.css';

export interface SplashScreenProps {
  readonly enabled: boolean;
  readonly minDurationMs?: number;
  readonly onDone: () => void;
}

export function SplashScreen({ enabled, minDurationMs = 1600, onDone }: SplashScreenProps) {
  const [canSkip, setCanSkip] = useState(false);
  const start = useMemo(() => Date.now(), []);

  useEffect(() => {
    if (!enabled) {
      onDone();
      return;
    }
    const timer = window.setTimeout(() => {
      setCanSkip(true);
    }, minDurationMs);
    return () => window.clearTimeout(timer);
  }, [enabled, minDurationMs, onDone]);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const handleSkip = () => {
      if (!canSkip) {
        return;
      }
      trackEvent('splash_skipped', { durationMs: Date.now() - start });
      onDone();
    };
    window.addEventListener('keydown', handleSkip);
    window.addEventListener('pointerdown', handleSkip);
    return () => {
      window.removeEventListener('keydown', handleSkip);
      window.removeEventListener('pointerdown', handleSkip);
    };
  }, [canSkip, enabled, onDone, start]);

  if (!enabled) {
    return null;
  }

  return (
    <div className="splash-screen" role="dialog" aria-label="Splash screen">
      <img
        className="splash-screen-bg"
        src={ENTRY_ASSETS.splash.background}
        alt=""
        aria-hidden="true"
        draggable={false}
      />
      <div className="splash-screen-inner">
        <img
          className="splash-screen-logo-primary"
          src={ENTRY_ASSETS.splash.logoPrimary}
          alt="Arcane Rune"
          draggable={false}
        />
        <img
          className="splash-screen-logo-compact"
          src={ENTRY_ASSETS.splash.logoCompact}
          alt=""
          aria-hidden="true"
          draggable={false}
        />
        <div className="splash-screen-legal-wrap">
          <img
            className="splash-screen-legal-bg"
            src={ENTRY_ASSETS.splash.legalOverlay}
            alt=""
            aria-hidden="true"
            draggable={false}
          />
          <div className="splash-screen-legal">Powered by Frontend Config Runtime</div>
        </div>
        <div className="splash-screen-tip">{canSkip ? 'Tap, click, or key press to continue' : ''}</div>
        <img
          className="splash-screen-cta"
          src={ENTRY_ASSETS.splash.cta}
          alt=""
          aria-hidden="true"
          draggable={false}
        />
      </div>
    </div>
  );
}
