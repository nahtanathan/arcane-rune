import { GAME_VISUAL_CONFIG } from '../config/gameVisualConfig';
import type { SymbolId } from '../config/symbols';
import type { ActiveWild } from '../game';
import type { CSSProperties } from 'react';

interface SlotSymbolProps {
  readonly symbolId: SymbolId;
  readonly isHighlighted: boolean;
  readonly activeWild: ActiveWild | null;
  readonly showWinFx: boolean;
  readonly showWildExpandFx: boolean;
  readonly showBonusTriggerFx: boolean;
  readonly isSpinning: boolean;
  readonly isDropping: boolean;
  readonly isTumbling: boolean;
  readonly tumbleMotion: {
    readonly row: number;
    readonly col: number;
    readonly translateYPx: number;
    readonly delayMs: number;
  } | null;
  readonly rowIndex: number;
  readonly columnIndex: number;
}

export function SlotSymbol({
  symbolId,
  isHighlighted,
  activeWild,
  showWinFx,
  showWildExpandFx,
  showBonusTriggerFx,
  isSpinning,
  isDropping,
  isTumbling,
  tumbleMotion,
  rowIndex,
  columnIndex,
}: SlotSymbolProps) {
  const { assets, symbols } = GAME_VISUAL_CONFIG;
  const symbol = symbols.byId[symbolId];
  const symbolAsset = assets.symbols[symbol.assetKey as keyof typeof assets.symbols];

  const className = [
    'slot-cell',
    isHighlighted ? 'slot-cell-highlighted' : '',
    activeWild ? 'slot-cell-active-wild' : '',
    isSpinning ? 'slot-cell-concealed' : '',
    isDropping ? 'slot-cell-dropping' : '',
    isTumbling ? 'slot-cell-tumbling' : '',
    tumbleMotion ? 'slot-cell-tumble-drop' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const cellStyle = {
    ['--slot-spin-offset' as '--slot-spin-offset']: `${columnIndex * 70}ms`,
    ['--slot-tumble-offset' as '--slot-tumble-offset']: `${columnIndex * 30 + rowIndex * 18}ms`,
    ['--slot-tumble-translate-y' as '--slot-tumble-translate-y']: tumbleMotion
      ? `${tumbleMotion.translateYPx}px`
      : '0px',
    ['--slot-tumble-delay-ms' as '--slot-tumble-delay-ms']: tumbleMotion
      ? `${tumbleMotion.delayMs}ms`
      : '0ms',
  } as CSSProperties;

  return (
    <div className={className} style={cellStyle}>
      <img className="slot-cell-bg" src={assets.grid.cell} alt="" draggable={false} />

      {isHighlighted ? <div className="slot-highlight-ring" aria-hidden="true" /> : null}

      {showWinFx ? (
        <img
          className="slot-fx slot-fx-win"
          src={assets.fx.winHighlight}
          alt=""
          aria-hidden="true"
          draggable={false}
        />
      ) : null}

      {activeWild && showWildExpandFx ? (
        <img
          className="slot-fx slot-fx-wild-expand"
          src={activeWild.direction === 'horizontal' ? assets.fx.wildExpandH : assets.fx.wildExpandV}
          alt=""
          aria-hidden="true"
          draggable={false}
        />
      ) : null}

      {showBonusTriggerFx ? (
        <img
          className="slot-fx slot-fx-bonus-trigger"
          src={assets.fx.bonusTrigger}
          alt=""
          aria-hidden="true"
          draggable={false}
        />
      ) : null}

      <img
        className="slot-symbol"
        src={symbolAsset}
        alt={symbol.name}
        draggable={false}
      />

      {activeWild ? (
        <div className="wild-multiplier-badge" aria-label={`Wild multiplier ${activeWild.multiplier}x`}>
          x{activeWild.multiplier}
        </div>
      ) : null}
    </div>
  );
}
