import type { SymbolId } from '../config/symbols';

export interface PreviewHudDefaults {
  readonly balance: number;
  readonly minBet: number;
  readonly maxBet: number;
  readonly stepBet: number;
  readonly initialBet: number;
}

export const PREVIEW_HUD_DEFAULTS: PreviewHudDefaults = {
  balance: 987654321,
  minBet: 100000,
  maxBet: 1000000,
  stepBet: 100000,
  initialBet: 100000,
};

export const PREVIEW_INITIAL_BOARD: readonly (readonly SymbolId[])[] = [
  ['L1', 'H2', 'L3', 'WH', 'L5'],
  ['H1', 'L2', 'S', 'L4', 'H3'],
  ['L5', 'WV', 'H4', 'L1', 'L2'],
  ['L3', 'H1', 'L4', 'S', 'H2'],
  ['WH', 'L5', 'L2', 'H3', 'WV'],
] as const;
