import type { SymbolId } from '../config/symbols';
import type { ActiveWild, GridPosition, WinningCluster } from './eventTypes';

export type PlaybackStatus = 'idle' | 'playing' | 'paused' | 'complete' | 'error';

export interface ViewState {
  readonly roundId: string | null;
  readonly board: readonly (readonly SymbolId[])[];
  readonly activeWilds: readonly ActiveWild[];
  readonly highlightedPositions: readonly GridPosition[];
  readonly winningClusters: readonly WinningCluster[];
  readonly multiplier: number;
  readonly betAmount: number;
  readonly winAmount: number;
  readonly totalWinAmount: number;
  readonly freeSpinsAwarded: number;
  readonly bonusSpinIndex: number;
  readonly bonusSpinsRemaining: number;
  readonly totalBonusWinAmount: number;
  readonly playbackStatus: PlaybackStatus;
  readonly lastEventType: string | null;
  readonly errorMessage: string | null;
}

export const EMPTY_BOARD: readonly (readonly SymbolId[])[] = [
  [],
  [],
  [],
  [],
  [],
] as const;

export const INITIAL_VIEW_STATE: ViewState = {
  roundId: null,
  board: EMPTY_BOARD,
  activeWilds: [],
  highlightedPositions: [],
  winningClusters: [],
  multiplier: 1,
  betAmount: 0,
  winAmount: 0,
  totalWinAmount: 0,
  freeSpinsAwarded: 0,
  bonusSpinIndex: 0,
  bonusSpinsRemaining: 0,
  totalBonusWinAmount: 0,
  playbackStatus: 'idle',
  lastEventType: null,
  errorMessage: null,
};

export function markPlaybackPlaying(state: ViewState): ViewState {
  return {
    ...state,
    playbackStatus: 'playing',
    errorMessage: null,
  };
}

export function markPlaybackComplete(state: ViewState): ViewState {
  return {
    ...state,
    playbackStatus: 'complete',
  };
}

export function markPlaybackError(state: ViewState, errorMessage: string): ViewState {
  return {
    ...state,
    playbackStatus: 'error',
    errorMessage,
  };
}
