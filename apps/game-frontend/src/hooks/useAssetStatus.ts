import { useEffect, useState } from 'react';

export type AssetStatus = 'loading' | 'loaded' | 'error';

const assetStatusCache = new Map<string, AssetStatus>();

export function useAssetStatus(src: string): AssetStatus {
  const [status, setStatus] = useState<AssetStatus>(
    () => assetStatusCache.get(src) ?? 'loading',
  );

  useEffect(() => {
    const cachedStatus = assetStatusCache.get(src);
    if (cachedStatus) {
      setStatus(cachedStatus);
      return;
    }

    let isActive = true;
    const image = new Image();

    const handleLoad = () => {
      assetStatusCache.set(src, 'loaded');
      if (isActive) {
        setStatus('loaded');
      }
    };

    const handleError = () => {
      assetStatusCache.set(src, 'error');
      if (isActive) {
        setStatus('error');
      }
    };

    image.addEventListener('load', handleLoad);
    image.addEventListener('error', handleError);
    image.src = src;

    return () => {
      isActive = false;
      image.removeEventListener('load', handleLoad);
      image.removeEventListener('error', handleError);
    };
  }, [src]);

  return status;
}
