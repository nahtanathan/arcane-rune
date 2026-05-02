import { describe, expect, it } from 'vitest';
import { validateExternalRoundPayload } from '../../game';
import { convertCarrotBookEventsToArcane, isCarrotBookEventList, normalizeStakeRoundEvents } from './carrotToArcaneEvents';

/** 5 reels × 7 rows with top/bottom padding (playable rows 1–5). */
function paddedRevealBoard(playable: readonly (readonly string[])[]): unknown[] {
  return playable.map((col, reelIdx) => {
    const top = { name: 'L1' };
    const bottom = { name: 'L2' };
    const mid = col.map((s) => ({ name: s }));
    return [top, ...mid, bottom];
  });
}

describe('carrotToArcaneEvents', () => {
  it('detects Carrot books by first event type', () => {
    expect(
      isCarrotBookEventList([
        { type: 'reveal', board: paddedRevealBoard(Array.from({ length: 5 }, () => ['L3', 'H1', 'S', 'L4', 'H2'])) },
      ]),
    ).toBe(true);
    expect(isCarrotBookEventList([{ type: 'ROUND_START', data: { roundId: 'x', betAmount: 1 } }])).toBe(false);
  });

  it('converts a minimal reveal + finalWin Carrot book into a valid native payload shape', () => {
    const playable = [
      ['L3', 'H3', 'L3', 'H2', 'L1'],
      ['L3', 'H4', 'L3', 'H4', 'L1'],
      ['H4', 'H4', 'H3', 'H4', 'H1'],
      ['H4', 'H2', 'H3', 'L2', 'L1'],
      ['H1', 'H1', 'L1', 'L2', 'L1'],
    ];
    const book = [
      { index: 0, type: 'reveal', board: paddedRevealBoard(playable) },
      { index: 1, type: 'finalWin', amount: 0 },
    ];
    const arcane = convertCarrotBookEventsToArcane(book, { roundId: 'r1', betAmount: 100_000 });
    expect(arcane[0]?.type).toBe('ROUND_START');
    expect(arcane[1]?.type).toBe('BOARD_REVEAL');
    expect(arcane[arcane.length - 1]?.type).toBe('ROUND_END');

    const validation = validateExternalRoundPayload({ roundId: 'r1', events: arcane });
    expect(validation.ok).toBe(true);
  });

  it('passes through native Arcane events via normalizeStakeRoundEvents', () => {
    const native = [
      { type: 'ROUND_START', data: { roundId: 'a', betAmount: 1 } },
      { type: 'BOARD_REVEAL', data: { board: Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => 'L1' as const)) } },
      {
        type: 'ROUND_END',
        data: {
          roundId: 'a',
          totalWinAmount: 0,
          finalBoard: Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => 'L1' as const)),
        },
      },
    ];
    const out = normalizeStakeRoundEvents(native, { roundId: 'a', betAmount: 1 });
    expect(out).toEqual(native);
  });
});
