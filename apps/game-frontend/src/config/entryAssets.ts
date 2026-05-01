import { ART_ASSETS } from './assets';

export const ENTRY_ASSETS = {
  splash: {
    background: '/assets/art/background/background_mainwithflame.png',
    logoPrimary: ART_ASSETS.grid.frame,
    logoCompact: ART_ASSETS.symbols.symbol_S,
    legalOverlay: ART_ASSETS.ui.balancePanel,
    cta: ART_ASSETS.ui.spin,
  },
  loading: {
    background: ART_ASSETS.background.main,
    logo: ART_ASSETS.symbols.symbol_WH,
    spinnerFrame: ART_ASSETS.fx.multiplierTick,
  },
} as const;
