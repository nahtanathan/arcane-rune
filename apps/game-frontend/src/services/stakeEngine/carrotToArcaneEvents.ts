/**
 * Maps Stake / Carrot math-sdk book events (e.g. `reveal`, `winInfo`, `tumbleBoard`)
 * into the native `GameEvent` stream expected by the Arcane Rune client.
 *
 * @see https://stakeengine.github.io/math-sdk/math_docs/quickstart/
 */
import { SYMBOL_BY_ID, type SymbolId } from '../../config/symbols';
import type { GameEvent, GridPosition, WinningCluster } from '../../game/eventTypes';

const NATIVE = {
  roundStart: 'ROUND_START',
  roundEnd: 'ROUND_END',
} as const;

const CARROT = {
  reveal: 'reveal',
  winInfo: 'winInfo',
  tumbleBoard: 'tumbleBoard',
  finalWin: 'finalWin',
  freeSpinTrigger: 'freeSpinTrigger',
  freeSpinRetrigger: 'freeSpinRetrigger',
  updateFreeSpin: 'updateFreeSpin',
  freeSpinEnd: 'freeSpinEnd',
} as const;

const SKIPPED = new Set([
  'setWin',
  'setTotalWin',
  'setTumbleWin',
  'updateTumbleWin',
  'wincap',
  'enterBonus',
  'updateGlobalMult',
  'applyMultiplierToTumble',
  'updateGrid',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNativeArcaneEventList(events: readonly unknown[]): boolean {
  const first = events[0];
  if (!isRecord(first)) {
    return false;
  }
  return first.type === NATIVE.roundStart;
}

function mapMathSymbolName(name: string): SymbolId {
  if (name in SYMBOL_BY_ID) {
    return name as SymbolId;
  }
  if (name === 'W') {
    return 'WH';
  }
  return name as SymbolId;
}

function parseCell(cell: unknown): SymbolId {
  if (typeof cell === 'string') {
    return mapMathSymbolName(cell);
  }
  if (isRecord(cell) && typeof cell.name === 'string') {
    return mapMathSymbolName(cell.name);
  }
  throw new Error('Carrot board cell has no string `name` or text symbol.');
}

/** Carrot `reveal` board: board[reel][row] top-to-bottom, with optional top/bottom padding rows. */
function boardFromCarrotReveal(board: unknown, numPlayable = 5): readonly (readonly SymbolId[])[] {
  if (!Array.isArray(board) || board.length < 1) {
    throw new Error('Carrot `reveal` has no `board` array.');
  }
  const reels = board as unknown[][];
  const depth = (reels[0] as unknown[]).length;
  const topPad = depth > numPlayable ? 1 : 0;
  if (depth < numPlayable) {
    throw new Error(`Carrot reveal board depth ${depth} is smaller than playable grid ${numPlayable}.`);
  }
  const grid: SymbolId[][] = [];
  for (let r = 0; r < numPlayable; r += 1) {
    const row: SymbolId[] = [];
    for (let c = 0; c < reels.length; c += 1) {
      const reelCol = reels[c] as unknown[];
      row.push(parseCell(reelCol[r + topPad]));
    }
    grid.push(row);
  }
  return grid;
}

/** Carrot win positions use `reel` + padded row index consistent with `win_info_event` (+1 when padding is on). */
function toPlayablePosition(
  pos: { readonly reel: number; readonly row: number },
  paddedGridHeight: number,
): GridPosition {
  if (paddedGridHeight > 5) {
    return { row: pos.row - 1, col: pos.reel };
  }
  return { row: pos.row, col: pos.reel };
}

function buildWinCalc(e: Record<string, unknown>, paddedHeight: number): GameEvent {
  const totalWin = e.totalWin;
  if (typeof totalWin !== 'number' || !Number.isInteger(totalWin) || totalWin < 0) {
    throw new Error('Carrot `winInfo` has invalid `totalWin`.');
  }
  const wins = e.wins;
  if (!Array.isArray(wins)) {
    throw new Error('Carrot `winInfo` has no `wins` array.');
  }
  const clusters: WinningCluster[] = [];
  for (const w of wins) {
    if (!isRecord(w)) {
      continue;
    }
    const sym = w.symbol;
    if (typeof sym !== 'string') {
      throw new Error('Carrot win entry missing `symbol` string.');
    }
    const symbolId = mapMathSymbolName(sym);
    const winAmount = w.win;
    if (typeof winAmount !== 'number' || !Number.isInteger(winAmount) || winAmount < 0) {
      throw new Error('Carrot win entry has invalid `win` amount.');
    }
    const rawPos = w.positions;
    if (!Array.isArray(rawPos)) {
      throw new Error('Carrot win entry has no `positions` array.');
    }
    const positions: GridPosition[] = [];
    for (const p of rawPos) {
      if (!isRecord(p) || typeof p.reel !== 'number' || typeof p.row !== 'number') {
        throw new Error('Carrot win position must have numeric `reel` and `row`.');
      }
      positions.push(
        toPlayablePosition(
          { reel: p.reel, row: p.row },
          paddedHeight,
        ),
      );
    }
    let wildMult = 1;
    const meta = w.meta;
    if (isRecord(meta) && typeof meta.wildMult === 'number' && Number.isInteger(meta.wildMult)) {
      wildMult = meta.wildMult;
    }
    clusters.push({
      symbolId,
      positions,
      amount: winAmount,
      wildMultiplierTotal: wildMult,
    });
  }
  return {
    type: 'WIN_CALC',
    data: {
      clusters,
      winAmount: totalWin,
      totalWinAmount: totalWin,
    },
  };
}

function applyTumbleBoard(
  e: Record<string, unknown>,
  working: readonly (readonly SymbolId[])[],
  paddedHeight: number,
): { readonly board: readonly (readonly SymbolId[])[]; readonly removed: readonly GridPosition[] } {
  const exploding = e.explodingSymbols;
  if (!Array.isArray(exploding)) {
    throw new Error('Carrot `tumbleBoard` has no `explodingSymbols` array.');
  }
  const ns = e.newSymbols;
  if (!Array.isArray(ns)) {
    throw new Error('Carrot `tumbleBoard` has no `newSymbols` array.');
  }
  const removed: GridPosition[] = [];
  const byColExplode: number[][] = Array.from({ length: 5 }, () => []);
  for (const p of exploding) {
    if (!isRecord(p) || typeof p.reel !== 'number' || typeof p.row !== 'number') {
      throw new Error('Invalid `explodingSymbols` entry.');
    }
    const play = toPlayablePosition(
      { reel: p.reel, row: p.row },
      paddedHeight,
    );
    if (play.col < 0 || play.col >= 5 || play.row < 0 || play.row >= 5) {
      throw new Error('Carrot `explodingSymbols` position is outside the 5×5 playable grid.');
    }
    removed.push(play);
    byColExplode[play.col]!.push(play.row);
  }
  const out = working.map((row) => [...row]) as SymbolId[][];
  for (let col = 0; col < 5; col += 1) {
    const expire = new Set(byColExplode[col]!.sort((a, b) => a - b));
    const survived: SymbolId[] = [];
    for (let r = 0; r < 5; r += 1) {
      if (!expire.has(r)) {
        const rowCells = working[r];
        if (!rowCells) {
          throw new Error('Working board is missing a row during tumble.');
        }
        survived.push(rowCells[col]!);
      }
    }
    const newTop: SymbolId[] = [];
    const colNew = ns[col] as unknown[] | undefined;
    if (Array.isArray(colNew)) {
      for (const c of colNew) {
        newTop.push(parseCell(c));
      }
    }
    const merged = [...newTop, ...survived];
    if (merged.length < 5) {
      throw new Error(
        `Column ${col} after tumble: not enough symbols (have ${merged.length}, need 5).`,
      );
    }
    const colVals = merged.slice(-5);
    for (let r = 0; r < 5; r += 1) {
      const destRow = out[r];
      if (!destRow) {
        throw new Error('Output board is missing a row during tumble.');
      }
      const sym = colVals[r];
      if (!sym) {
        throw new Error('Tumble column slice produced an undefined symbol.');
      }
      destRow[col] = sym;
    }
  }
  return { board: out, removed };
}

function parseBonusTrigger(e: Record<string, unknown>, paddedHeight: number): GameEvent {
  const totalFs = e.totalFs;
  if (typeof totalFs !== 'number' || !Number.isInteger(totalFs) || totalFs < 0) {
    throw new Error('Carrot free-spin trigger has invalid `totalFs`.');
  }
  const pos = e.positions;
  if (!Array.isArray(pos)) {
    throw new Error('Carrot free-spin trigger has no `positions` array.');
  }
  const triggerPositions: GridPosition[] = [];
  for (const p of pos) {
    if (p == null) {
      continue;
    }
    if (!isRecord(p) || typeof p.reel !== 'number' || typeof p.row !== 'number') {
      continue;
    }
    triggerPositions.push(
      toPlayablePosition(
        { reel: p.reel, row: p.row },
        paddedHeight,
      ),
    );
  }
  return {
    type: 'BONUS_TRIGGER',
    data: {
      freeSpinsAwarded: totalFs,
      triggerPositions,
    },
  };
}

function parseBonusStep(
  e: Record<string, unknown>,
  board: readonly (readonly SymbolId[])[] | null,
): GameEvent {
  const amount = e.amount;
  const total = e.total;
  if (typeof amount !== 'number' || typeof total !== 'number') {
    throw new Error('Carrot `updateFreeSpin` requires numeric `amount` and `total`.');
  }
  const spinIndex = Math.max(0, Math.floor(amount));
  const spinsRemaining = Math.max(0, Math.floor(total - amount));
  const b = board ?? emptyBoard();
  return {
    type: 'BONUS_STEP',
    data: {
      spinIndex,
      spinsRemaining,
      board: b,
      winAmount: 0,
      totalBonusWinAmount: 0,
    },
  };
}

function emptyBoard(): readonly (readonly SymbolId[])[] {
  const dead: SymbolId = 'L1';
  return Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => dead));
}

function extractFinalWinMinor(events: readonly unknown[]): number {
  let last = 0;
  for (const ev of events) {
    if (!isRecord(ev)) {
      continue;
    }
    if (ev.type === CARROT.finalWin && typeof ev.amount === 'number' && Number.isInteger(ev.amount)) {
      last = ev.amount;
    }
  }
  return last;
}

export interface CarrotConversionContext {
  readonly roundId: string;
  readonly betAmount: number;
}

/**
 * Returns true if this looks like a Carrot / math-sdk book stream (lowercase `type` strings).
 */
export function isCarrotBookEventList(events: readonly unknown[]): boolean {
  if (events.length === 0) {
    return false;
  }
  const first = events[0];
  if (!isRecord(first) || typeof first.type !== 'string') {
    return false;
  }
  return first.type === CARROT.reveal || first.type === CARROT.freeSpinTrigger;
}

export function convertCarrotBookEventsToArcane(
  events: readonly unknown[],
  ctx: CarrotConversionContext,
): readonly GameEvent[] {
  let paddedRevealHeight = 5;
  let workingBoard: readonly (readonly SymbolId[])[] | null = null;

  const out: GameEvent[] = [
    {
      type: 'ROUND_START',
      data: {
        roundId: ctx.roundId,
        betAmount: ctx.betAmount,
      },
    },
  ];

  for (const raw of events) {
    if (!isRecord(raw)) {
      continue;
    }
    const t = raw.type;
    if (typeof t !== 'string') {
      continue;
    }

    if (SKIPPED.has(t)) {
      continue;
    }

    switch (t) {
      case CARROT.reveal: {
        const board = boardFromCarrotReveal(raw.board, 5);
        paddedRevealHeight = Array.isArray(raw.board) && (raw.board as unknown[][])[0]
          ? ((raw.board as unknown[][])[0] as unknown[]).length
          : 5;
        workingBoard = board;
        out.push({
          type: 'BOARD_REVEAL',
          data: { board },
        });
        break;
      }
      case CARROT.winInfo: {
        out.push(buildWinCalc(raw, paddedRevealHeight));
        break;
      }
      case CARROT.tumbleBoard: {
        if (!workingBoard) {
          throw new Error('Carrot `tumbleBoard` before any `reveal`.');
        }
        const { board, removed } = applyTumbleBoard(raw, workingBoard, paddedRevealHeight);
        workingBoard = board;
        out.push({
          type: 'TUMBLE',
          data: {
            removedPositions: removed,
            boardAfterTumble: board,
          },
        });
        break;
      }
      case CARROT.freeSpinTrigger:
      case CARROT.freeSpinRetrigger: {
        out.push(parseBonusTrigger(raw, paddedRevealHeight));
        break;
      }
      case CARROT.updateFreeSpin: {
        out.push(parseBonusStep(raw, workingBoard));
        break;
      }
      case CARROT.freeSpinEnd:
        break;
      case CARROT.finalWin:
        break;
      default:
        break;
    }
  }

  const totalWin = extractFinalWinMinor(events);
  const finalBoard = workingBoard ?? emptyBoard();
  out.push({
    type: 'ROUND_END',
    data: {
      roundId: ctx.roundId,
      totalWinAmount: totalWin,
      finalBoard,
    },
  });

  return out;
}

export function normalizeStakeRoundEvents(
  events: readonly unknown[],
  ctx: CarrotConversionContext,
): readonly GameEvent[] {
  if (events.length === 0) {
    return [];
  }
  if (isNativeArcaneEventList(events)) {
    return events as GameEvent[];
  }
  if (isCarrotBookEventList(events)) {
    return convertCarrotBookEventsToArcane(events, ctx);
  }
  return events as GameEvent[];
}
