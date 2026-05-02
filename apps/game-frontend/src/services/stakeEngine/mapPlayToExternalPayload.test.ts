import { describe, expect, it } from 'vitest';
import type { WalletPlayResponseBody } from './stakeWalletClient';
import { mapStakePlayResponseToExternalPayload } from './mapPlayToExternalPayload';

describe('mapStakePlayResponseToExternalPayload', () => {
  const balance = { amount: 100, currency: 'USD' };

  it('maps round.events', () => {
    const body: WalletPlayResponseBody = {
      balance,
      round: {
        id: 'round-1',
        events: [{ type: 'ROUND_START', data: { roundId: 'round-1', betAmount: 1 } }],
      },
    };
    const mapped = mapStakePlayResponseToExternalPayload(body);
    expect(mapped).not.toBeNull();
    expect(mapped!.roundId).toBe('round-1');
    expect(mapped!.events).toHaveLength(1);
  });

  it('maps round.state.events', () => {
    const events = [{ type: 'ROUND_START', data: { roundId: 'r2', betAmount: 2 } }];
    const body: WalletPlayResponseBody = {
      balance,
      round: {
        roundId: 'r2',
        state: { events },
      },
    };
    expect(mapStakePlayResponseToExternalPayload(body)).toEqual({
      roundId: 'r2',
      events,
    });
  });

  it('maps round.state.frontend.events', () => {
    const events = [{ type: 'ROUND_START', data: { roundId: 'r3', betAmount: 1 } }];
    const body: WalletPlayResponseBody = {
      balance,
      round: {
        uuid: 'r3',
        state: { frontend: { events } },
      },
    };
    expect(mapStakePlayResponseToExternalPayload(body)).toEqual({
      roundId: 'r3',
      events,
    });
  });

  it('returns null when round id cannot be resolved', () => {
    const body: WalletPlayResponseBody = {
      balance,
      round: {
        events: [{ type: 'ROUND_START', data: { roundId: 'x', betAmount: 1 } }],
      },
    };
    expect(mapStakePlayResponseToExternalPayload(body)).toBeNull();
  });

  it('normalizes Carrot reveal + finalWin into native events when betAmount is provided', () => {
    const play = [
      'L3,H3,L3,H2,L1',
      'L3,H4,L3,H4,L1',
      'H4,H4,H3,H4,H1',
      'H4,H2,H3,L2,L1',
      'H1,H1,L1,L2,L1',
    ].map((row) => row.split(','));
    const padCol = (cells: string[]) => [{ name: 'L1' }, ...cells.map((s) => ({ name: s })), { name: 'L2' }];
    const board = play[0]!.map((_, col) => padCol(play.map((r) => r[col]!)));
    const body: WalletPlayResponseBody = {
      balance,
      round: {
        id: 'round-c1',
        events: [
          { type: 'reveal', board },
          { type: 'finalWin', amount: 0 },
        ],
      },
    };
    const mapped = mapStakePlayResponseToExternalPayload(body, { betAmount: 200_000 });
    expect(mapped).not.toBeNull();
    expect(mapped!.events[0]).toEqual(
      expect.objectContaining({ type: 'ROUND_START', data: { roundId: 'round-c1', betAmount: 200_000 } }),
    );
    expect(mapped!.events[1]?.type).toBe('BOARD_REVEAL');
    expect(mapped!.events[mapped!.events.length - 1]?.type).toBe('ROUND_END');
  });
});
