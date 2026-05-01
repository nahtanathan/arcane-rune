import type { GameEvent } from './eventTypes';
import type { ViewState } from './viewState';

function assertBoardShape(board: readonly (readonly unknown[])[]): void {
  if (board.length !== 5) {
    throw new Error(`Invalid board row count: ${board.length}`);
  }

  for (const row of board) {
    if (row.length !== 5) {
      throw new Error(`Invalid board column count: ${row.length}`);
    }
  }
}

function applyRoundStart(state: ViewState, event: Extract<GameEvent, { type: 'ROUND_START' }>): ViewState {
  return {
    ...state,
    roundId: event.data.roundId,
    betAmount: event.data.betAmount,
    winAmount: 0,
    totalWinAmount: 0,
    highlightedPositions: [],
    winningClusters: [],
    activeWilds: [],
    multiplier: 1,
    freeSpinsAwarded: 0,
    bonusSpinIndex: 0,
    bonusSpinsRemaining: 0,
    totalBonusWinAmount: 0,
    lastEventType: event.type,
  };
}

function applyBoardReveal(state: ViewState, event: Extract<GameEvent, { type: 'BOARD_REVEAL' }>): ViewState {
  assertBoardShape(event.data.board);

  return {
    ...state,
    board: event.data.board,
    highlightedPositions: [],
    winningClusters: [],
    lastEventType: event.type,
  };
}

function applyVsWildSpawn(state: ViewState, event: Extract<GameEvent, { type: 'VS_WILD_SPAWN' }>): ViewState {
  return {
    ...state,
    activeWilds: [...state.activeWilds, event.data.wild],
    lastEventType: event.type,
  };
}

function applyVsWildExpand(state: ViewState, event: Extract<GameEvent, { type: 'VS_WILD_EXPAND' }>): ViewState {
  const wildExists = state.activeWilds.some((wild) => wild.id === event.data.wildId);

  if (!wildExists) {
    throw new Error(`Cannot expand missing wild: ${event.data.wildId}`);
  }

  return {
    ...state,
    highlightedPositions: event.data.affectedPositions,
    lastEventType: event.type,
  };
}

function applyWinCalc(state: ViewState, event: Extract<GameEvent, { type: 'WIN_CALC' }>): ViewState {
  return {
    ...state,
    winningClusters: event.data.clusters,
    highlightedPositions: event.data.clusters.flatMap((cluster) => cluster.positions),
    winAmount: event.data.winAmount,
    totalWinAmount: event.data.totalWinAmount,
    lastEventType: event.type,
  };
}

function applyTumble(state: ViewState, event: Extract<GameEvent, { type: 'TUMBLE' }>): ViewState {
  assertBoardShape(event.data.boardAfterTumble);

  return {
    ...state,
    board: event.data.boardAfterTumble,
    highlightedPositions: [],
    winningClusters: [],
    lastEventType: event.type,
  };
}

function applyMultiplierUpdate(
  state: ViewState,
  event: Extract<GameEvent, { type: 'MULTIPLIER_UPDATE' }>,
): ViewState {
  return {
    ...state,
    multiplier: event.data.multiplier,
    lastEventType: event.type,
  };
}

function applyBonusTrigger(state: ViewState, event: Extract<GameEvent, { type: 'BONUS_TRIGGER' }>): ViewState {
  return {
    ...state,
    freeSpinsAwarded: event.data.freeSpinsAwarded,
    bonusSpinsRemaining: event.data.freeSpinsAwarded,
    highlightedPositions: event.data.triggerPositions,
    lastEventType: event.type,
  };
}

function applyBonusStep(state: ViewState, event: Extract<GameEvent, { type: 'BONUS_STEP' }>): ViewState {
  assertBoardShape(event.data.board);

  return {
    ...state,
    board: event.data.board,
    bonusSpinIndex: event.data.spinIndex,
    bonusSpinsRemaining: event.data.spinsRemaining,
    winAmount: event.data.winAmount,
    totalBonusWinAmount: event.data.totalBonusWinAmount,
    lastEventType: event.type,
  };
}

function applyRoundEnd(state: ViewState, event: Extract<GameEvent, { type: 'ROUND_END' }>): ViewState {
  assertBoardShape(event.data.finalBoard);

  return {
    ...state,
    board: event.data.finalBoard,
    totalWinAmount: event.data.totalWinAmount,
    highlightedPositions: [],
    winningClusters: [],
    lastEventType: event.type,
  };
}

export function applyGameEvent(state: ViewState, event: GameEvent): ViewState {
  switch (event.type) {
    case 'ROUND_START':
      return applyRoundStart(state, event);
    case 'BOARD_REVEAL':
      return applyBoardReveal(state, event);
    case 'VS_WILD_SPAWN':
      return applyVsWildSpawn(state, event);
    case 'VS_WILD_EXPAND':
      return applyVsWildExpand(state, event);
    case 'WIN_CALC':
      return applyWinCalc(state, event);
    case 'TUMBLE':
      return applyTumble(state, event);
    case 'MULTIPLIER_UPDATE':
      return applyMultiplierUpdate(state, event);
    case 'BONUS_TRIGGER':
      return applyBonusTrigger(state, event);
    case 'BONUS_STEP':
      return applyBonusStep(state, event);
    case 'ROUND_END':
      return applyRoundEnd(state, event);
    default: {
      const neverEvent: never = event;
      throw new Error(`Unhandled game event: ${JSON.stringify(neverEvent)}`);
    }
  }
}
