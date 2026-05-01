import type { GameEvent } from './eventTypes';

export const MOCK_ROUND_EVENTS: readonly GameEvent[] = [
  {
    type: 'ROUND_START',
    data: {
      roundId: 'preview-round-001',
      betAmount: 100000,
    },
  },
  {
    type: 'BOARD_REVEAL',
    data: {
      board: [
        ['L1', 'H2', 'L3', 'WH', 'L5'],
        ['H1', 'L2', 'S', 'L4', 'H3'],
        ['L5', 'WV', 'H4', 'L1', 'L2'],
        ['L3', 'H1', 'L4', 'S', 'H2'],
        ['WH', 'L5', 'L2', 'H3', 'WV'],
      ],
    },
  },
  {
    type: 'VS_WILD_SPAWN',
    data: {
      wild: {
        id: 'wild-h-1',
        symbolId: 'WH',
        position: { row: 0, col: 3 },
        direction: 'horizontal',
        multiplier: 2,
      },
    },
  },
  {
    type: 'VS_WILD_EXPAND',
    data: {
      wildId: 'wild-h-1',
      affectedPositions: [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 0, col: 2 },
        { row: 0, col: 3 },
        { row: 0, col: 4 },
      ],
    },
  },
  {
    type: 'WIN_CALC',
    data: {
      clusters: [
        {
          symbolId: 'L1',
          positions: [
            { row: 0, col: 0 },
            { row: 0, col: 1 },
            { row: 0, col: 2 },
            { row: 0, col: 3 },
            { row: 0, col: 4 },
          ],
          amount: 450000,
          wildMultiplierTotal: 2,
        },
      ],
      winAmount: 450000,
      totalWinAmount: 450000,
    },
  },
  {
    type: 'MULTIPLIER_UPDATE',
    data: {
      multiplier: 2,
      reason: 'cascade',
    },
  },
  {
    type: 'TUMBLE',
    data: {
      removedPositions: [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 0, col: 2 },
        { row: 0, col: 3 },
        { row: 0, col: 4 },
      ],
      boardAfterTumble: [
        ['L4', 'L3', 'H1', 'WH', 'S'],
        ['H1', 'L2', 'S', 'L4', 'H3'],
        ['L5', 'WV', 'H4', 'L1', 'L2'],
        ['L3', 'H1', 'L4', 'S', 'H2'],
        ['WH', 'L5', 'L2', 'H3', 'WV'],
      ],
    },
  },
  {
    type: 'ROUND_END',
    data: {
      roundId: 'preview-round-001',
      totalWinAmount: 450000,
      finalBoard: [
        ['L4', 'L3', 'H1', 'WH', 'S'],
        ['H1', 'L2', 'S', 'L4', 'H3'],
        ['L5', 'WV', 'H4', 'L1', 'L2'],
        ['L3', 'H1', 'L4', 'S', 'H2'],
        ['WH', 'L5', 'L2', 'H3', 'WV'],
      ],
    },
  },
] as const;
