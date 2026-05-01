import type { SymbolId } from '../config/symbols';
import type {
  BonusStepEvent,
  BonusTriggerEvent,
  EventDirection,
  GameEvent,
  GridPosition,
  MultiplierUpdateEvent,
  TumbleEvent,
  WinCalcEvent,
  WinningCluster,
} from './eventTypes';
import {
  DEFAULT_MATH_PROFILE,
  resolveBaseFreeSpins,
  resolveBonusRetriggerSpins,
  type MathProfileRuntime,
} from './math/loadMathProfile';
import type { ExternalRoundPayload, RoundEventProvider, SpinRequestInput } from './roundProvider';

type Board = SymbolId[][];
type ReelStops = number[];

function randomInt(maxExclusive: number): number {
  return Math.floor(Math.random() * maxExclusive);
}

function getReelSymbol(profile: MathProfileRuntime, reelIndex: number, stop: number): SymbolId {
  const strip = profile.reelStrips[reelIndex] ?? profile.reelStrips[0] ?? (['L1'] as const);
  const normalized = ((stop % strip.length) + strip.length) % strip.length;
  return strip[normalized] ?? 'L1';
}

function createInitialBoardAndStops(profile: MathProfileRuntime): { board: Board; reelStops: ReelStops } {
  const n = profile.boardSize;
  const reelStops: ReelStops = profile.reelStrips.map((strip) => randomInt(strip.length));
  const board: Board = Array.from({ length: n }, () => Array<SymbolId>(n).fill('L1'));
  for (let col = 0; col < n; col += 1) {
    const stop = reelStops[col] ?? 0;
    for (let row = 0; row < n; row += 1) {
      const rowRef = board[row];
      if (!rowRef) {
        continue;
      }
      rowRef[col] = getReelSymbol(profile, col, stop - row);
    }
  }
  return { board, reelStops };
}

function cloneBoard(board: Board): Board {
  return board.map((row) => [...row]);
}

function positionKey(position: GridPosition): string {
  return `${position.row}:${position.col}`;
}

function isPayoutSymbol(symbolId: SymbolId): boolean {
  return symbolId !== 'S' && symbolId !== 'WH' && symbolId !== 'WV';
}

function isScatterCell(board: Board, row: number, col: number): boolean {
  return (board[row]?.[col] ?? 'L1') === 'S';
}

/** Treats WH/WV and VS expanded-line cells (non-scatter) as wild for cluster connectivity. */
function cellActsAsWild(
  profile: MathProfileRuntime,
  board: Board,
  row: number,
  col: number,
  expandedWildKeys: ReadonlySet<string>,
): boolean {
  const n = profile.boardSize;
  if (row < 0 || row >= n || col < 0 || col >= n) {
    return false;
  }
  if (isScatterCell(board, row, col)) {
    return false;
  }
  const sym = board[row]?.[col] ?? 'L1';
  if (sym === 'WH' || sym === 'WV') {
    return true;
  }
  return expandedWildKeys.has(positionKey({ row, col }));
}

function collectWildAnchors(profile: MathProfileRuntime, board: Board): GridPosition[] {
  const anchors: GridPosition[] = [];
  const n = profile.boardSize;
  for (let row = 0; row < n; row += 1) {
    for (let col = 0; col < n; col += 1) {
      const sym = board[row]?.[col];
      if (sym === 'WH' || sym === 'WV') {
        anchors.push({ row, col });
      }
    }
  }
  return anchors;
}

/** Spread line through anchor; drops scatter cells (they block wild overlay). */
function buildSpreadLine(
  profile: MathProfileRuntime,
  board: Board,
  anchor: GridPosition,
  direction: EventDirection,
): GridPosition[] {
  const n = profile.boardSize;
  const line: GridPosition[] = [];
  if (direction === 'horizontal') {
    for (let col = 0; col < n; col += 1) {
      const p: GridPosition = { row: anchor.row, col };
      if (!isScatterCell(board, p.row, p.col)) {
        line.push(p);
      }
    }
  } else {
    for (let row = 0; row < n; row += 1) {
      const p: GridPosition = { row, col: anchor.col };
      if (!isScatterCell(board, p.row, p.col)) {
        line.push(p);
      }
    }
  }
  return line;
}

interface WildSpreadOutcome {
  readonly events: readonly GameEvent[];
  readonly expandedWildKeys: ReadonlySet<string>;
  readonly lineKeys: ReadonlySet<string>;
  readonly spawnMultiplier: number;
}

/** Builds wild spread data when RNG hits; caller emits events only if wins occur on this cascade. */
function rollWildSpread(
  profile: MathProfileRuntime,
  board: Board,
  roundId: string,
  cascadeIndex: number,
  seq: number,
): WildSpreadOutcome | null {
  const anchors = collectWildAnchors(profile, board);
  if (anchors.length === 0 || Math.random() >= profile.wildSpreadChance) {
    return null;
  }
  const anchor = anchors[randomInt(anchors.length)] ?? anchors[0];
  if (!anchor) {
    return null;
  }
  const direction: EventDirection = randomInt(2) === 0 ? 'horizontal' : 'vertical';
  const line = buildSpreadLine(profile, board, anchor, direction);
  if (line.length === 0) {
    return null;
  }

  const spawnMultiplier =
    profile.wildSpawnMultMin +
    randomInt(profile.wildSpawnMultMax - profile.wildSpawnMultMin + 1);
  const wildId = `${roundId}-w-${cascadeIndex}-${seq}`;
  const symbolId = direction === 'horizontal' ? 'WH' : 'WV';

  const lineKeys = new Set(line.map(positionKey));
  const expandedWildKeys = new Set(lineKeys);

  const events: GameEvent[] = [
    {
      type: 'VS_WILD_SPAWN',
      data: {
        wild: {
          id: wildId,
          symbolId,
          position: anchor,
          direction,
          multiplier: spawnMultiplier,
        },
      },
    },
    {
      type: 'VS_WILD_EXPAND',
      data: {
        wildId,
        affectedPositions: line,
      },
    },
  ];

  return { events, expandedWildKeys, lineKeys, spawnMultiplier };
}

function getClusterAmount(
  profile: MathProfileRuntime,
  cluster: WinningCluster,
  betAmount: number,
  multiplier: number,
): number {
  const table = profile.paytablePerUnit[cluster.symbolId];
  if (!table) {
    return 0;
  }
  const size = cluster.positions.length;
  const perUnit = size >= 5 ? table.c5 : size === 4 ? table.c4 : table.c3;
  return Math.round(betAmount * perUnit * Math.max(1, multiplier));
}

function findWinningClusters(
  profile: MathProfileRuntime,
  board: Board,
  betAmount: number,
  multiplier: number,
  expandedWildKeys: ReadonlySet<string>,
  wildLineKeys: ReadonlySet<string>,
  spawnMultiplier: number,
): WinningCluster[] {
  const n = profile.boardSize;
  const visited = new Set<string>();
  const clusters: WinningCluster[] = [];
  const directions: readonly [number, number][] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  for (let row = 0; row < n; row += 1) {
    for (let col = 0; col < n; col += 1) {
      if (isScatterCell(board, row, col)) {
        continue;
      }
      const symbolId = board[row]?.[col] ?? 'L1';
      if (!isPayoutSymbol(symbolId)) {
        continue;
      }
      const start: GridPosition = { row, col };
      if (visited.has(positionKey(start))) {
        continue;
      }
      const queue: GridPosition[] = [start];
      const positions: GridPosition[] = [];
      visited.add(positionKey(start));
      const clusterSymbol = symbolId;

      while (queue.length > 0) {
        const current = queue.shift();
        if (!current) {
          continue;
        }
        positions.push(current);

        for (const [dr, dc] of directions) {
          const nr = current.row + dr;
          const nc = current.col + dc;
          if (nr < 0 || nr >= n || nc < 0 || nc >= n) {
            continue;
          }
          const nextPos: GridPosition = { row: nr, col: nc };
          const key = positionKey(nextPos);
          if (visited.has(key)) {
            continue;
          }
          if (isScatterCell(board, nr, nc)) {
            continue;
          }

          if (cellActsAsWild(profile, board, nr, nc, expandedWildKeys)) {
            visited.add(key);
            queue.push(nextPos);
            continue;
          }

          if ((board[nr]?.[nc] ?? 'L1') === clusterSymbol) {
            visited.add(key);
            queue.push(nextPos);
          }
        }
      }

      if (positions.length >= 3) {
        const touchesWildLine =
          spawnMultiplier > 0 && positions.some((p) => wildLineKeys.has(positionKey(p)));
        const wildMultiplierTotal = touchesWildLine ? spawnMultiplier : 0;
        const cluster: WinningCluster = {
          symbolId: clusterSymbol,
          positions,
          amount: 0,
          wildMultiplierTotal,
        };
        clusters.push({
          ...cluster,
          amount: getClusterAmount(profile, cluster, betAmount, multiplier),
        });
      }
    }
  }

  return clusters;
}

function applyTumble(
  profile: MathProfileRuntime,
  board: Board,
  removedPositions: readonly GridPosition[],
  reelStops: ReelStops,
): { board: Board; reelStops: ReelStops } {
  const n = profile.boardSize;
  const removedByColumn = new Map<number, Set<number>>();
  for (const position of removedPositions) {
    const set = removedByColumn.get(position.col) ?? new Set<number>();
    set.add(position.row);
    removedByColumn.set(position.col, set);
  }

  const next = cloneBoard(board);
  const nextStops = [...reelStops];
  for (let col = 0; col < n; col += 1) {
    const removedRows = removedByColumn.get(col);
    if (!removedRows || removedRows.size === 0) {
      continue;
    }
    const survivors: SymbolId[] = [];
    for (let row = n - 1; row >= 0; row -= 1) {
      if (!removedRows.has(row)) {
        survivors.push(next[row]?.[col] ?? 'L1');
      }
    }
    while (survivors.length < n) {
      nextStops[col] = (nextStops[col] ?? 0) + 1;
      survivors.push(getReelSymbol(profile, col, nextStops[col] ?? 0));
    }
    for (let row = n - 1; row >= 0; row -= 1) {
      const symbol =
        survivors[n - 1 - row] ?? getReelSymbol(profile, col, (nextStops[col] ?? 0) + 1);
      const rowRef = next[row];
      if (!rowRef) {
        continue;
      }
      rowRef[col] = symbol;
    }
  }
  return { board: next, reelStops: nextStops };
}

function collectScatterPositions(profile: MathProfileRuntime, board: Board): GridPosition[] {
  const positions: GridPosition[] = [];
  const n = profile.boardSize;
  for (let row = 0; row < n; row += 1) {
    for (let col = 0; col < n; col += 1) {
      if (board[row]?.[col] === 'S') {
        positions.push({ row, col });
      }
    }
  }
  return positions;
}

/** Runs cluster-pay cascades for base game or a single bonus spin. Mutates board/reelStops copies. */
function runCascadeSequence(
  profile: MathProfileRuntime,
  board: Board,
  reelStops: ReelStops,
  betAmount: number,
  roundId: string,
  wildSeqRef: { n: number },
  bonusGlobalMultRef: { value: number } | null,
  roundWinTracker: { value: number },
): { board: Board; reelStops: ReelStops; events: GameEvent[]; phaseWin: number } {
  let boardMut = cloneBoard(board);
  let reelStopsMut = [...reelStops];
  let multiplier = 1;
  let phaseWin = 0;
  const events: GameEvent[] = [];
  let cascadeCount = 0;

  while (cascadeCount < profile.cascadeMaxSteps) {
    const candidateSpread = rollWildSpread(profile, boardMut, roundId, cascadeCount, wildSeqRef.n);
    const expandedWildKeys = candidateSpread?.expandedWildKeys ?? new Set<string>();
    const wildLineKeys = candidateSpread?.lineKeys ?? new Set<string>();
    const spawnMultForClusters = candidateSpread?.spawnMultiplier ?? 0;
    const baseBonusMult = bonusGlobalMultRef?.value ?? 1;
    const payoutMultiplierPre = bonusGlobalMultRef
      ? multiplier * baseBonusMult
      : multiplier + (candidateSpread ? candidateSpread.spawnMultiplier - 1 : 0);

    let clusters = findWinningClusters(
      profile,
      boardMut,
      betAmount,
      payoutMultiplierPre,
      expandedWildKeys,
      wildLineKeys,
      spawnMultForClusters,
    );

    if (clusters.length === 0) {
      break;
    }

    const spreadTouchesWin =
      !!candidateSpread &&
      clusters.some((cluster) =>
        cluster.positions.some((position) => wildLineKeys.has(positionKey(position))),
      );

    if (candidateSpread && !spreadTouchesWin) {
      clusters = findWinningClusters(
        profile,
        boardMut,
        betAmount,
        multiplier * baseBonusMult,
        new Set(),
        new Set(),
        0,
      );
    }

    if (clusters.length === 0) {
      break;
    }

    if (spreadTouchesWin && candidateSpread) {
      wildSeqRef.n += 1;
      events.push(...candidateSpread.events);
      if (bonusGlobalMultRef) {
        bonusGlobalMultRef.value = Math.min(
          profile.bonusGlobalMultCap,
          bonusGlobalMultRef.value * candidateSpread.spawnMultiplier,
        );
        const combinedMult = multiplier * bonusGlobalMultRef.value;
        events.push({
          type: 'MULTIPLIER_UPDATE',
          data: {
            multiplier: Math.max(1, Math.round(combinedMult)),
            reason: 'bonus',
          },
        });
        clusters = findWinningClusters(
          profile,
          boardMut,
          betAmount,
          combinedMult,
          expandedWildKeys,
          wildLineKeys,
          spawnMultForClusters,
        );
      } else {
        multiplier = payoutMultiplierPre;
        events.push({
          type: 'MULTIPLIER_UPDATE',
          data: {
            multiplier,
            reason: 'wild',
          },
        });
      }
    }

    const winAmount = clusters.reduce((sum, cluster) => sum + cluster.amount, 0);
    phaseWin += winAmount;
    roundWinTracker.value += winAmount;

    const winEvent: WinCalcEvent = {
      type: 'WIN_CALC',
      data: {
        clusters,
        winAmount,
        totalWinAmount: roundWinTracker.value,
      },
    };
    events.push(winEvent);

    const uniqueRemoved = new Map<string, GridPosition>();
    for (const cluster of clusters) {
      for (const position of cluster.positions) {
        uniqueRemoved.set(positionKey(position), position);
      }
    }
    const removedPositions = [...uniqueRemoved.values()];
    const tumble = applyTumble(profile, boardMut, removedPositions, reelStopsMut);
    boardMut = tumble.board;
    reelStopsMut = tumble.reelStops;

    const tumbleEvent: TumbleEvent = {
      type: 'TUMBLE',
      data: {
        removedPositions,
        boardAfterTumble: cloneBoard(boardMut),
      },
    };
    events.push(tumbleEvent);

    multiplier += 1;
    const cascadeMultDisplay = bonusGlobalMultRef
      ? Math.max(1, Math.round(multiplier * bonusGlobalMultRef.value))
      : multiplier;
    const multiplierEvent: MultiplierUpdateEvent = {
      type: 'MULTIPLIER_UPDATE',
      data: {
        multiplier: cascadeMultDisplay,
        reason: 'cascade',
      },
    };
    events.push(multiplierEvent);
    cascadeCount += 1;
  }

  return { board: boardMut, reelStops: reelStopsMut, events, phaseWin };
}

function buildBonusPhase(
  profile: MathProfileRuntime,
  roundId: string,
  initialFreeSpins: number,
  baseBetAmount: number,
  wildSeqRef: { n: number },
  roundWinTracker: { value: number },
): { events: GameEvent[]; totalBonusWinAmount: number } {
  const events: GameEvent[] = [];
  const bonusGlobalMultRef = { value: 1 };
  let spinsRemaining = initialFreeSpins;
  let bonusWinRunningTotal = 0;
  let spinOrdinal = 0;
  let iterations = 0;

  while (spinsRemaining > 0 && iterations < profile.bonusMaxSpinIterations) {
    iterations += 1;
    spinOrdinal += 1;
    const fresh = createInitialBoardAndStops(profile);
    let bonusBoard = fresh.board;
    let reelStops = fresh.reelStops;

    events.push({
      type: 'BOARD_REVEAL',
      data: {
        board: cloneBoard(bonusBoard),
      },
    });

    const cascade = runCascadeSequence(
      profile,
      bonusBoard,
      reelStops,
      baseBetAmount,
      roundId,
      wildSeqRef,
      bonusGlobalMultRef,
      roundWinTracker,
    );
    events.push(...cascade.events);
    bonusBoard = cascade.board;
    reelStops = cascade.reelStops;
    bonusWinRunningTotal += cascade.phaseWin;

    const retriggers = resolveBonusRetriggerSpins(profile, collectScatterPositions(profile, bonusBoard).length);
    spinsRemaining += retriggers;
    spinsRemaining -= 1;

    const bonusStep: BonusStepEvent = {
      type: 'BONUS_STEP',
      data: {
        spinIndex: spinOrdinal,
        spinsRemaining: Math.max(0, spinsRemaining),
        board: cloneBoard(bonusBoard),
        winAmount: cascade.phaseWin,
        totalBonusWinAmount: bonusWinRunningTotal,
      },
    };
    events.push(bonusStep);
  }

  return { events, totalBonusWinAmount: bonusWinRunningTotal };
}

export class MockRoundEventProvider implements RoundEventProvider {
  private roundCounter = 1;

  constructor(private readonly profile: MathProfileRuntime = DEFAULT_MATH_PROFILE) {}

  async requestSpin(input: SpinRequestInput): Promise<ExternalRoundPayload> {
    const { profile } = this;
    const roundId = `live-round-${String(this.roundCounter).padStart(6, '0')}`;
    this.roundCounter += 1;

    const events: GameEvent[] = [];
    events.push({
      type: 'ROUND_START',
      data: {
        roundId,
        betAmount: input.betAmount,
      },
    });

    const initial = createInitialBoardAndStops(profile);
    let board = initial.board;
    let reelStops = initial.reelStops;
    events.push({
      type: 'BOARD_REVEAL',
      data: {
        board: cloneBoard(board),
      },
    });

    const wildSeqRef = { n: 0 };
    const roundWinTracker = { value: 0 };
    const baseCascade = runCascadeSequence(
      profile,
      board,
      reelStops,
      input.betAmount,
      roundId,
      wildSeqRef,
      null,
      roundWinTracker,
    );
    events.push(...baseCascade.events);
    board = baseCascade.board;
    reelStops = baseCascade.reelStops;
    let totalWinAmount = roundWinTracker.value;

    const scatterPositions = collectScatterPositions(profile, board);
    let totalBonusWinAmount = 0;
    if (scatterPositions.length >= profile.baseScatterTriggerMin) {
      const freeSpinsAwarded = resolveBaseFreeSpins(profile, scatterPositions.length);
      const bonusTrigger: BonusTriggerEvent = {
        type: 'BONUS_TRIGGER',
        data: {
          freeSpinsAwarded,
          triggerPositions: scatterPositions.slice(0, 5),
        },
      };
      events.push(bonusTrigger);
      const bonusPhase = buildBonusPhase(
        profile,
        roundId,
        freeSpinsAwarded,
        input.betAmount,
        wildSeqRef,
        roundWinTracker,
      );
      totalWinAmount = roundWinTracker.value;
      totalBonusWinAmount = bonusPhase.totalBonusWinAmount;
      events.push(...bonusPhase.events);
    }

    events.push({
      type: 'ROUND_END',
      data: {
        roundId,
        totalWinAmount,
        finalBoard: cloneBoard(board),
      },
    });

    return {
      roundId,
      events,
    };
  }
}

export const mockRoundEventProvider = new MockRoundEventProvider();
