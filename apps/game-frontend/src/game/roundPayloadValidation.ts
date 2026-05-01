import { SYMBOL_BY_ID, type SymbolId } from '../config/symbols';
import type { GameEvent, GridPosition, WinningCluster } from './eventTypes';
import type { ExternalRoundPayload } from './roundProvider';

export type RoundPayloadValidationResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly message: string };

const GRID_SIZE = 5;

function fail(message: string): RoundPayloadValidationResult {
  return {
    ok: false,
    message,
  };
}

function isKnownSymbolId(symbolId: unknown): symbolId is SymbolId {
  return typeof symbolId === 'string' && symbolId in SYMBOL_BY_ID;
}

function isMoneyUnitValue(value: number): boolean {
  return Number.isInteger(value) && value >= 0;
}

function isNonNegativeInteger(value: number): boolean {
  return Number.isInteger(value) && value >= 0;
}

function validatePosition(
  position: GridPosition | null | undefined,
  label: string,
): RoundPayloadValidationResult {
  if (!position) {
    return fail(`${label} is missing.`);
  }

  if (
    !Number.isInteger(position.row) ||
    position.row < 0 ||
    position.row >= GRID_SIZE ||
    !Number.isInteger(position.col) ||
    position.col < 0 ||
    position.col >= GRID_SIZE
  ) {
    return fail(`${label} is out of bounds at row ${position.row}, col ${position.col}.`);
  }

  return { ok: true };
}

function validateBoard(
  board: readonly (readonly SymbolId[])[] | null | undefined,
  label: string,
): RoundPayloadValidationResult {
  if (!Array.isArray(board)) {
    return fail(`${label} must be an array.`);
  }

  if (board.length !== GRID_SIZE) {
    return fail(`${label} must have ${GRID_SIZE} rows.`);
  }

  for (const [rowIndex, row] of board.entries()) {
    if (!Array.isArray(row)) {
      return fail(`${label} row ${rowIndex} must be an array.`);
    }

    if (row.length !== GRID_SIZE) {
      return fail(`${label} row ${rowIndex} must have ${GRID_SIZE} columns.`);
    }

    for (const [columnIndex, symbolId] of row.entries()) {
      if (!isKnownSymbolId(symbolId)) {
        return fail(`${label} has an unknown symbol at row ${rowIndex}, col ${columnIndex}.`);
      }
    }
  }

  return { ok: true };
}

function validateCluster(
  cluster: WinningCluster,
  index: number,
): RoundPayloadValidationResult {
  if (!isKnownSymbolId(cluster.symbolId)) {
    return fail(`WIN_CALC cluster ${index} uses an unknown symbol ID.`);
  }

  if (!isMoneyUnitValue(cluster.amount)) {
    return fail(`WIN_CALC cluster ${index} amount must be a non-negative integer.`);
  }

  if (!isNonNegativeInteger(cluster.wildMultiplierTotal)) {
    return fail(`WIN_CALC cluster ${index} wild multiplier total must be a non-negative integer.`);
  }

  if (!Array.isArray(cluster.positions)) {
    return fail(`WIN_CALC cluster ${index} positions must be an array.`);
  }

  for (const [positionIndex, position] of cluster.positions.entries()) {
    const validation = validatePosition(
      position,
      `WIN_CALC cluster ${index} position ${positionIndex}`,
    );
    if (!validation.ok) {
      return validation;
    }
  }

  return { ok: true };
}

function validateRoundBoundary(
  event: Extract<GameEvent, { type: 'ROUND_START' | 'ROUND_END' }>,
  payloadRoundId: string,
  index: number,
): RoundPayloadValidationResult {
  const eventRoundId = event.data?.roundId;
  if (eventRoundId !== payloadRoundId) {
    return fail(`${event.type} at index ${index} must use payload roundId "${payloadRoundId}".`);
  }

  return { ok: true };
}

function validateEvent(
  event: GameEvent,
  index: number,
  payloadRoundId: string,
  spawnedWildIds: Set<string>,
): RoundPayloadValidationResult {
  switch (event.type) {
    case 'ROUND_START': {
      const data = event.data;
      const boundaryValidation = validateRoundBoundary(event, payloadRoundId, index);
      if (!boundaryValidation.ok) {
        return boundaryValidation;
      }

      if (!isMoneyUnitValue(data?.betAmount)) {
        return fail(`ROUND_START at index ${index} betAmount must be a non-negative integer.`);
      }

      return { ok: true };
    }
    case 'BOARD_REVEAL':
      return validateBoard(event.data?.board, `BOARD_REVEAL at index ${index}`);
    case 'VS_WILD_SPAWN': {
      const wild = event.data?.wild;
      if (!wild) {
        return fail(`VS_WILD_SPAWN at index ${index} is missing wild data.`);
      }

      if (wild.symbolId !== 'WH' && wild.symbolId !== 'WV') {
        return fail(`VS_WILD_SPAWN at index ${index} must use WH or WV.`);
      }

      if (typeof wild.id !== 'string' || !wild.id.trim()) {
        return fail(`VS_WILD_SPAWN at index ${index} must have a non-empty wild id.`);
      }

      if (!isNonNegativeInteger(wild.multiplier)) {
        return fail(`VS_WILD_SPAWN at index ${index} multiplier must be a non-negative integer.`);
      }

      const positionValidation = validatePosition(
        wild.position,
        `VS_WILD_SPAWN at index ${index} wild position`,
      );
      if (!positionValidation.ok) {
        return positionValidation;
      }

      spawnedWildIds.add(wild.id);
      return { ok: true };
    }
    case 'VS_WILD_EXPAND':
      if (!spawnedWildIds.has(event.data?.wildId ?? '')) {
        return fail(
          `VS_WILD_EXPAND at index ${index} references missing wild "${event.data?.wildId ?? ''}".`,
        );
      }

      if (!Array.isArray(event.data?.affectedPositions)) {
        return fail(`VS_WILD_EXPAND at index ${index} affectedPositions must be an array.`);
      }

      for (const [positionIndex, position] of event.data.affectedPositions.entries()) {
        const positionValidation = validatePosition(
          position,
          `VS_WILD_EXPAND at index ${index} affected position ${positionIndex}`,
        );
        if (!positionValidation.ok) {
          return positionValidation;
        }
      }

      return { ok: true };
    case 'WIN_CALC':
      if (!isMoneyUnitValue(event.data?.winAmount)) {
        return fail(`WIN_CALC at index ${index} winAmount must be a non-negative integer.`);
      }

      if (!isMoneyUnitValue(event.data?.totalWinAmount)) {
        return fail(`WIN_CALC at index ${index} totalWinAmount must be a non-negative integer.`);
      }

      if (!Array.isArray(event.data?.clusters)) {
        return fail(`WIN_CALC at index ${index} clusters must be an array.`);
      }

      for (const [clusterIndex, cluster] of event.data.clusters.entries()) {
        const clusterValidation = validateCluster(cluster, clusterIndex);
        if (!clusterValidation.ok) {
          return clusterValidation;
        }
      }

      return { ok: true };
    case 'TUMBLE': {
      const boardValidation = validateBoard(
        event.data?.boardAfterTumble,
        `TUMBLE at index ${index} boardAfterTumble`,
      );
      if (!boardValidation.ok) {
        return boardValidation;
      }

      if (!Array.isArray(event.data?.removedPositions)) {
        return fail(`TUMBLE at index ${index} removedPositions must be an array.`);
      }

      for (const [positionIndex, position] of event.data.removedPositions.entries()) {
        const positionValidation = validatePosition(
          position,
          `TUMBLE at index ${index} removed position ${positionIndex}`,
        );
        if (!positionValidation.ok) {
          return positionValidation;
        }
      }

      return { ok: true };
    }
    case 'MULTIPLIER_UPDATE':
      if (!isNonNegativeInteger(event.data?.multiplier)) {
        return fail(`MULTIPLIER_UPDATE at index ${index} multiplier must be a non-negative integer.`);
      }

      return { ok: true };
    case 'BONUS_TRIGGER':
      if (!isNonNegativeInteger(event.data?.freeSpinsAwarded)) {
        return fail(`BONUS_TRIGGER at index ${index} freeSpinsAwarded must be a non-negative integer.`);
      }

      if (!Array.isArray(event.data?.triggerPositions)) {
        return fail(`BONUS_TRIGGER at index ${index} triggerPositions must be an array.`);
      }

      for (const [positionIndex, position] of event.data.triggerPositions.entries()) {
        const positionValidation = validatePosition(
          position,
          `BONUS_TRIGGER at index ${index} trigger position ${positionIndex}`,
        );
        if (!positionValidation.ok) {
          return positionValidation;
        }
      }

      return { ok: true };
    case 'BONUS_STEP': {
      const boardValidation = validateBoard(
        event.data?.board,
        `BONUS_STEP at index ${index} board`,
      );
      if (!boardValidation.ok) {
        return boardValidation;
      }

      if (!isNonNegativeInteger(event.data?.spinIndex)) {
        return fail(`BONUS_STEP at index ${index} spinIndex must be a non-negative integer.`);
      }

      if (!isNonNegativeInteger(event.data?.spinsRemaining)) {
        return fail(`BONUS_STEP at index ${index} spinsRemaining must be a non-negative integer.`);
      }

      if (!isMoneyUnitValue(event.data?.winAmount)) {
        return fail(`BONUS_STEP at index ${index} winAmount must be a non-negative integer.`);
      }

      if (!isMoneyUnitValue(event.data?.totalBonusWinAmount)) {
        return fail(`BONUS_STEP at index ${index} totalBonusWinAmount must be a non-negative integer.`);
      }

      return { ok: true };
    }
    case 'ROUND_END': {
      const boundaryValidation = validateRoundBoundary(event, payloadRoundId, index);
      if (!boundaryValidation.ok) {
        return boundaryValidation;
      }

      const boardValidation = validateBoard(
        event.data?.finalBoard,
        `ROUND_END at index ${index} finalBoard`,
      );
      if (!boardValidation.ok) {
        return boardValidation;
      }

      if (!isMoneyUnitValue(event.data?.totalWinAmount)) {
        return fail(`ROUND_END at index ${index} totalWinAmount must be a non-negative integer.`);
      }

      return { ok: true };
    }
    default: {
      const neverEvent: never = event;
      return fail(`Unsupported event type: ${JSON.stringify(neverEvent)}`);
    }
  }
}

export function validateExternalRoundPayload(
  payload: ExternalRoundPayload,
): RoundPayloadValidationResult {
  if (typeof payload.roundId !== 'string' || !payload.roundId.trim()) {
    return fail('External round payload must include a non-empty roundId.');
  }

  if (!Array.isArray(payload.events) || payload.events.length === 0) {
    return fail('External round payload must contain at least one event.');
  }

  const firstEvent = payload.events[0];
  if (!firstEvent || firstEvent.type !== 'ROUND_START') {
    return fail('External round payload must start with ROUND_START.');
  }

  const lastEvent = payload.events[payload.events.length - 1];
  if (!lastEvent || lastEvent.type !== 'ROUND_END') {
    return fail('External round payload must end with ROUND_END.');
  }

  let roundStartCount = 0;
  let roundEndCount = 0;
  const spawnedWildIds = new Set<string>();

  for (const [index, event] of payload.events.entries()) {
    if (event.type === 'ROUND_START') {
      roundStartCount += 1;
    }

    if (event.type === 'ROUND_END') {
      roundEndCount += 1;
      if (index !== payload.events.length - 1) {
        return fail(`ROUND_END at index ${index} must be the terminal event.`);
      }
    }

    const validation = validateEvent(event, index, payload.roundId, spawnedWildIds);
    if (!validation.ok) {
      return validation;
    }
  }

  if (roundStartCount !== 1) {
    return fail(`External round payload must contain exactly one ROUND_START, found ${roundStartCount}.`);
  }

  if (roundEndCount !== 1) {
    return fail(`External round payload must contain exactly one ROUND_END, found ${roundEndCount}.`);
  }

  return { ok: true };
}
