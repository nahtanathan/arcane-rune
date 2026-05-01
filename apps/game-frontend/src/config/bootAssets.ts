import { ART_ASSETS } from './assets';
import { ENTRY_ASSETS } from './entryAssets';

function collectAssetUrls(value: unknown, urls: string[]): void {
  if (typeof value === 'string') {
    urls.push(value);
    return;
  }
  if (value && typeof value === 'object') {
    for (const nestedValue of Object.values(value)) {
      collectAssetUrls(nestedValue, urls);
    }
  }
}

const collected: string[] = [];
collectAssetUrls(ART_ASSETS, collected);

const OPTIONAL_ART_ASSET_URLS = new Set<string>([
  ART_ASSETS.ui.auto,
  ART_ASSETS.ui.bonusBuy,
  ART_ASSETS.ui.bottomPanel,
  ART_ASSETS.ui.winPanel,
  ART_ASSETS.bonus.intro,
]);

export const CRITICAL_BOOT_ASSET_URLS = [...new Set(collected)].filter(
  (url) => !OPTIONAL_ART_ASSET_URLS.has(url),
);

export const ENTRY_BOOT_ASSET_URLS = [
  ENTRY_ASSETS.splash.background,
  ENTRY_ASSETS.splash.logoPrimary,
  ENTRY_ASSETS.splash.logoCompact,
  ENTRY_ASSETS.splash.legalOverlay,
  ENTRY_ASSETS.splash.cta,
  ENTRY_ASSETS.loading.background,
  ENTRY_ASSETS.loading.logo,
  ENTRY_ASSETS.loading.spinnerFrame,
];

export const OPTIONAL_LAZY_ASSET_URLS = [...OPTIONAL_ART_ASSET_URLS];

export const BOOT_ASSET_URLS = [...new Set([...CRITICAL_BOOT_ASSET_URLS, ...ENTRY_BOOT_ASSET_URLS])];
