import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { BOOT_ASSET_URLS, OPTIONAL_LAZY_ASSET_URLS } from '../../config/bootAssets';
import { preloadAssets } from '../../services/assetPreloader';
import { trackEvent } from '../../services/telemetry';
import { BootOverlay } from './BootOverlay';
import { SplashScreen } from './SplashScreen';

type BootPhase = 'idle' | 'preloading' | 'ready' | 'failed' | 'splash';

interface BootGateProps {
  readonly splashEnabled: boolean;
  readonly children: ReactNode;
}

export function BootGate({ splashEnabled, children }: BootGateProps) {
  const [phase, setPhase] = useState<BootPhase>('idle');
  const [loaded, setLoaded] = useState(0);
  const [total, setTotal] = useState(BOOT_ASSET_URLS.length);
  const [failedAssets, setFailedAssets] = useState<readonly string[]>([]);

  const startBoot = useCallback(() => {
    setPhase('preloading');
    setFailedAssets([]);
    trackEvent('boot_start', { totalAssets: BOOT_ASSET_URLS.length });
    void preloadAssets(BOOT_ASSET_URLS, (progress) => {
      setLoaded(progress.loaded);
      setTotal(progress.total);
      setFailedAssets(progress.failed);
    }).then((result) => {
      if (result.ok) {
        trackEvent('boot_ready', { totalAssets: BOOT_ASSET_URLS.length });
        setPhase(splashEnabled ? 'splash' : 'ready');
        return;
      }
      trackEvent('boot_fail', { failedAssets: result.failed.length });
      setPhase('failed');
      setFailedAssets(result.failed);
    });
  }, [splashEnabled]);

  useEffect(() => {
    if (phase !== 'ready' || OPTIONAL_LAZY_ASSET_URLS.length === 0) {
      return;
    }
    void preloadAssets(OPTIONAL_LAZY_ASSET_URLS, () => {
      // Lazy assets do not block boot flow.
    });
  }, [phase]);

  useEffect(() => {
    if (phase === 'idle') {
      startBoot();
    }
  }, [phase, startBoot]);

  const showOverlay = useMemo(() => phase === 'preloading' || phase === 'failed', [phase]);

  return (
    <>
      {phase === 'ready' ? children : null}
      {phase === 'splash' ? (
        <SplashScreen enabled={splashEnabled} onDone={() => setPhase('ready')} />
      ) : null}
      {showOverlay ? (
        <BootOverlay
          loaded={loaded}
          total={total}
          phase={phase === 'failed' ? 'failed' : 'preloading'}
          failedAssets={failedAssets}
          onRetry={startBoot}
        />
      ) : null}
    </>
  );
}
