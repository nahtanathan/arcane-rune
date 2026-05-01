export interface AssetPreloadProgress {
  readonly loaded: number;
  readonly total: number;
  readonly failed: readonly string[];
}

export interface AssetPreloadResult {
  readonly ok: boolean;
  readonly failed: readonly string[];
}

function preloadImage(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const onLoad = () => resolve();
    const onError = () => reject(new Error(`Failed to load asset: ${src}`));
    image.addEventListener('load', onLoad, { once: true });
    image.addEventListener('error', onError, { once: true });
    image.src = src;
  });
}

export async function preloadAssets(
  urls: readonly string[],
  onProgress: (progress: AssetPreloadProgress) => void,
): Promise<AssetPreloadResult> {
  const total = urls.length;
  let loaded = 0;
  const failed: string[] = [];

  onProgress({ loaded, total, failed });

  await Promise.all(
    urls.map(async (url) => {
      try {
        await preloadImage(url);
      } catch {
        failed.push(url);
      } finally {
        loaded += 1;
        onProgress({ loaded, total, failed: [...failed] });
      }
    }),
  );

  return { ok: failed.length === 0, failed };
}
