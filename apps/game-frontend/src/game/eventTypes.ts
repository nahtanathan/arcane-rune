import type { SymbolId } from '../config/symbols';

export type EventDirection = 'horizontal' | 'vertical';

export interface GridPosition {
  readonly row: number;
  readonly col: number;
}

export interface ActiveWild {
  readonly id: string;
  readonly symbolId: 'WH' | 'WV';
  readonly position: GridPosition;
  readonly direction: EventDirection;
  readonly multiplier: number;
}

export interface WinningCluster {
  readonly symbolId: SymbolId;
  readonly positions: readonly GridPosition[];
  readonly amount: number;
  readonly wildMultiplierTotal: number;
}

export interface RoundStartEvent {
  readonly type: 'ROUND_START';
  readonly data: {
    readonly roundId: string;
    readonly betAmount: number;
  };
}

export interface BoardRevealEvent {
  readonly type: 'BOARD_REVEAL';
  readonly data: {
    readonly board: readonly (readonly SymbolId[])[];
  };
}

export interface VsWildSpawnEvent {
  readonly type: 'VS_WILD_SPAWN';
  readonly data: {
    readonly wild: ActiveWild;
  };
}

export interface VsWildExpandEvent {
  readonly type: 'VS_WILD_EXPAND';
  readonly data: {
    readonly wildId: string;
    readonly affectedPositions: readonly GridPosition[];
  };
}

export interface WinCalcEvent {
  readonly type: 'WIN_CALC';
  readonly data: {
    readonly clusters: readonly WinningCluster[];
    readonly winAmount: number;
    readonly totalWinAmount: number;
  };
}

export interface TumbleEvent {
  readonly type: 'TUMBLE';
  readonly data: {
    readonly removedPositions: readonly GridPosition[];
    readonly boardAfterTumble: readonly (readonly SymbolId[])[];
  };
}

export interface MultiplierUpdateEvent {
  readonly type: 'MULTIPLIER_UPDATE';
  readonly data: {
    readonly multiplier: number;
    readonly reason: 'cascade' | 'wild' | 'bonus' | 'retrigger';
  };
}

export interface BonusTriggerEvent {
  readonly type: 'BONUS_TRIGGER';
  readonly data: {
    readonly freeSpinsAwarded: number;
    readonly triggerPositions: readonly GridPosition[];
  };
}

export interface BonusStepEvent {
  readonly type: 'BONUS_STEP';
  readonly data: {
    readonly spinIndex: number;
    readonly spinsRemaining: number;
    readonly board: readonly (readonly SymbolId[])[];
    readonly winAmount: number;
    readonly totalBonusWinAmount: number;
  };
}

export interface RoundEndEvent {
  readonly type: 'ROUND_END';
  readonly data: {
    readonly roundId: string;
    readonly totalWinAmount: number;
    readonly finalBoard: readonly (readonly SymbolId[])[];
  };
}

export type GameEvent =
  | RoundStartEvent
  | BoardRevealEvent
  | VsWildSpawnEvent
  | VsWildExpandEvent
  | WinCalcEvent
  | TumbleEvent
  | MultiplierUpdateEvent
  | BonusTriggerEvent
  | BonusStepEvent
  | RoundEndEvent;

export type GameEventType = GameEvent['type'];
