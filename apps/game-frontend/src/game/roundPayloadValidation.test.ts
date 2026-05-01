import { describe, expect, it } from 'vitest';
import { MOCK_ROUND_EVENTS } from './mockEvents';
import type { ExternalRoundPayload } from './roundProvider';
import { validateExternalRoundPayload } from './roundPayloadValidation';

function createPayload(events: ExternalRoundPayload['events']): ExternalRoundPayload {
  return {
    roundId: 'preview-round-001',
    events,
  };
}

describe('validateExternalRoundPayload', () => {
  it('accepts a valid preview-style payload', () => {
    const result = validateExternalRoundPayload(createPayload(MOCK_ROUND_EVENTS));

    expect(result.ok).toBe(true);
  });

  it('rejects a payload with no events', () => {
    const result = validateExternalRoundPayload(createPayload([]));

    expect(result).toEqual({
      ok: false,
      message: 'External round payload must contain at least one event.',
    });
  });

  it('rejects a payload with an invalid board shape', () => {
    const invalidEvents = MOCK_ROUND_EVENTS.map((event) =>
      event.type === 'BOARD_REVEAL'
        ? {
            ...event,
            data: {
              ...event.data,
              board: [['L1']] as const,
            },
          }
        : event,
    );

    const result = validateExternalRoundPayload(createPayload(invalidEvents));

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toContain('BOARD_REVEAL');
      expect(result.message).toContain('5 rows');
    }
  });

  it('rejects out-of-bounds positions', () => {
    const invalidEvents = MOCK_ROUND_EVENTS.map((event) =>
      event.type === 'TUMBLE'
        ? {
            ...event,
            data: {
              ...event.data,
              removedPositions: [{ row: 5, col: 0 }],
            },
          }
        : event,
    );

    const result = validateExternalRoundPayload(createPayload(invalidEvents));

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toContain('out of bounds');
    }
  });

  it('rejects wild expands that reference an unspawned wild', () => {
    const invalidEvents = MOCK_ROUND_EVENTS.map((event) =>
      event.type === 'VS_WILD_EXPAND'
        ? {
            ...event,
            data: {
              ...event.data,
              wildId: 'missing-wild',
            },
          }
        : event,
    );

    const result = validateExternalRoundPayload(createPayload(invalidEvents));

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toContain('references missing wild');
    }
  });

  it('rejects mismatched round end ids', () => {
    const invalidEvents = MOCK_ROUND_EVENTS.map((event) =>
      event.type === 'ROUND_END'
        ? {
            ...event,
            data: {
              ...event.data,
              roundId: 'wrong-round-id',
            },
          }
        : event,
    );

    const result = validateExternalRoundPayload(createPayload(invalidEvents));

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toContain('ROUND_END');
      expect(result.message).toContain('preview-round-001');
    }
  });
});
