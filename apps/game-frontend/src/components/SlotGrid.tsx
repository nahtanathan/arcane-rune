import { GAME_VISUAL_CONFIG } from '../config/gameVisualConfig';
import type { SymbolId } from '../config/symbols';
import type { ActiveWild, GridPosition } from '../game';
import { SlotSymbol } from './SlotSymbol';
import type { CSSProperties } from 'react';

interface SlotGridProps {
  readonly board: readonly (readonly SymbolId[])[];
  readonly highlightedPositions: readonly GridPosition[];
  readonly activeWilds: readonly ActiveWild[];
  readonly winningPositions?: readonly GridPosition[];
  readonly bonusTriggerPositions?: readonly GridPosition[];
  readonly showWildExpandFx?: boolean;
  readonly isSpinning: boolean;
  readonly spinningColumns: readonly number[];
  readonly droppingColumns: readonly number[];
  readonly tumblingPositions: readonly GridPosition[];
  readonly tumbleMotion: readonly {
    readonly row: number;
    readonly col: number;
    readonly translateYPx: number;
    readonly delayMs: number;
  }[];
  readonly spinDurationMs: number;
}

function isHighlighted(
  rowIndex: number,
  columnIndex: number,
  highlightedPositions: readonly GridPosition[],
): boolean {
  return highlightedPositions.some(
    (position) => position.row === rowIndex && position.col === columnIndex,
  );
}

function findWildAt(
  rowIndex: number,
  columnIndex: number,
  activeWilds: readonly ActiveWild[],
): ActiveWild | null {
  return (
    activeWilds.find(
      (wild) => wild.position.row === rowIndex && wild.position.col === columnIndex,
    ) ?? null
  );
}

function isTumbling(
  rowIndex: number,
  columnIndex: number,
  tumblingPositions: readonly GridPosition[],
): boolean {
  return tumblingPositions.some(
    (position) => position.row === rowIndex && position.col === columnIndex,
  );
}

function findTumbleMotion(
  rowIndex: number,
  columnIndex: number,
  tumbleMotion: readonly {
    readonly row: number;
    readonly col: number;
    readonly translateYPx: number;
    readonly delayMs: number;
  }[],
) {
  return (
    tumbleMotion.find(
      (motion) => motion.row === rowIndex && motion.col === columnIndex,
    ) ?? null
  );
}

export function SlotGrid({
  board,
  highlightedPositions,
  activeWilds,
  winningPositions = [],
  bonusTriggerPositions = [],
  showWildExpandFx = false,
  isSpinning,
  spinningColumns,
  droppingColumns,
  tumblingPositions,
  tumbleMotion,
  spinDurationMs,
}: SlotGridProps) {
  const { layout } = GAME_VISUAL_CONFIG;
  const gridStyle = {
    left: layout.grid.x,
    top: layout.grid.y,
    width: layout.grid.width,
    height: layout.grid.height,
    gridTemplateColumns: `repeat(${layout.grid.columns}, ${layout.grid.cellSize}px)`,
    gridTemplateRows: `repeat(${layout.grid.rows}, ${layout.grid.cellSize}px)`,
    gap: layout.grid.gap,
    '--grid-cell-size': `${layout.grid.cellSize}px`,
    '--slot-cell-bg-size': `${layout.grid.cellBackgroundSize}px`,
    '--slot-symbol-size': `${layout.grid.symbolSize}px`,
    '--slot-spin-duration': `${spinDurationMs}ms`,
  } as CSSProperties;

  return (
    <section
      className="slot-grid"
      aria-label="Slot grid"
      style={gridStyle}
    >
      {board.flatMap((row, rowIndex) =>
        row.map((symbolId, columnIndex) => (
          <SlotSymbol
            key={`${rowIndex}-${columnIndex}`}
            symbolId={symbolId}
            isHighlighted={isHighlighted(rowIndex, columnIndex, highlightedPositions)}
            activeWild={findWildAt(rowIndex, columnIndex, activeWilds)}
            showWinFx={isHighlighted(rowIndex, columnIndex, winningPositions)}
            showWildExpandFx={showWildExpandFx}
            showBonusTriggerFx={isHighlighted(rowIndex, columnIndex, bonusTriggerPositions)}
            isSpinning={isSpinning && spinningColumns.includes(columnIndex)}
            isDropping={droppingColumns.includes(columnIndex)}
            isTumbling={isTumbling(rowIndex, columnIndex, tumblingPositions)}
            tumbleMotion={findTumbleMotion(rowIndex, columnIndex, tumbleMotion)}
            rowIndex={rowIndex}
            columnIndex={columnIndex}
          />
        )),
      )}
    </section>
  );
}
