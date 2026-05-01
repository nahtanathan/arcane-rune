import { ART_ASSETS } from './assets';
import { GAME_LAYOUT } from './layout';
import { SYMBOLS, SYMBOL_BY_ID } from './symbols';

export const GAME_VISUAL_CONFIG = {
  gameId: 'arcane-rune-vs-wilds',
  title: 'Arcane Rune',

  assets: ART_ASSETS,
  layout: GAME_LAYOUT,

  symbols: {
    list: SYMBOLS,
    byId: SYMBOL_BY_ID,
  },

  theme: {
    colors: {
      background: '#0B0A0F',
      stone: '#1A1722',
      magicPurple: '#A855F7',
      gold: '#FBBF24',
      cyan: '#22D3EE',
      red: '#EF4444',
      white: '#F9FAFB',
    },
  },
} as const;

export type GameVisualConfig = typeof GAME_VISUAL_CONFIG;
