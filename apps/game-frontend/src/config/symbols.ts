export type SymbolId =
  | 'L1'
  | 'L2'
  | 'L3'
  | 'L4'
  | 'L5'
  | 'H1'
  | 'H2'
  | 'H3'
  | 'H4'
  | 'WH'
  | 'WV'
  | 'S';

export type SymbolType = 'low' | 'high' | 'wild' | 'scatter';

export interface SymbolConfig {
  readonly id: SymbolId;
  readonly type: SymbolType;
  readonly name: string;
  readonly assetKey: string;
}

export const SYMBOLS: readonly SymbolConfig[] = [
  { id: 'L1', type: 'low', name: 'Fire Rune', assetKey: 'symbol_L1' },
  { id: 'L2', type: 'low', name: 'Water Rune', assetKey: 'symbol_L2' },
  { id: 'L3', type: 'low', name: 'Nature Rune', assetKey: 'symbol_L3' },
  { id: 'L4', type: 'low', name: 'Void Rune', assetKey: 'symbol_L4' },
  { id: 'L5', type: 'low', name: 'Arcane Rune', assetKey: 'symbol_L5' },

  { id: 'H1', type: 'high', name: 'Sun Relic', assetKey: 'symbol_H1' },
  { id: 'H2', type: 'high', name: 'Arcane Orb', assetKey: 'symbol_H2' },
  { id: 'H3', type: 'high', name: 'Wolf Idol', assetKey: 'symbol_H3' },
  { id: 'H4', type: 'high', name: 'Demon Mask', assetKey: 'symbol_H4' },

  { id: 'WH', type: 'wild', name: 'Horizontal VS Wild', assetKey: 'symbol_WH' },
  { id: 'WV', type: 'wild', name: 'Vertical VS Wild', assetKey: 'symbol_WV' },
  { id: 'S', type: 'scatter', name: 'Scatter Crystal', assetKey: 'symbol_S' },
] as const;

export const SYMBOL_BY_ID: Readonly<Record<SymbolId, SymbolConfig>> =
  Object.fromEntries(SYMBOLS.map((symbol) => [symbol.id, symbol])) as Readonly<
    Record<SymbolId, SymbolConfig>
  >;
