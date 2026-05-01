import { describe, expect, it } from 'vitest';
import {
  DEFAULT_MATH_PROFILE,
  parseMathProfile,
  resolveBaseFreeSpins,
  resolveBonusRetriggerSpins,
} from './loadMathProfile';

describe('loadMathProfile', () => {
  it('loads bundled v1 profile', () => {
    expect(DEFAULT_MATH_PROFILE.version).toBe('1');
    expect(DEFAULT_MATH_PROFILE.boardSize).toBe(5);
    expect(DEFAULT_MATH_PROFILE.bonusMaxSpinIterations).toBe(120);
    expect(DEFAULT_MATH_PROFILE.bonusGlobalMultCap).toBe(120);
    expect(DEFAULT_MATH_PROFILE.reelStrips).toHaveLength(5);
    expect(DEFAULT_MATH_PROFILE.paytablePerUnit.L1?.c3).toBeGreaterThan(0);
  });

  it('resolves base free spins from scatter count', () => {
    expect(resolveBaseFreeSpins(DEFAULT_MATH_PROFILE, 2)).toBe(0);
    expect(resolveBaseFreeSpins(DEFAULT_MATH_PROFILE, 3)).toBe(10);
    expect(resolveBaseFreeSpins(DEFAULT_MATH_PROFILE, 4)).toBe(15);
    expect(resolveBaseFreeSpins(DEFAULT_MATH_PROFILE, 9)).toBe(15);
  });

  it('resolves bonus retrigger spins', () => {
    expect(resolveBonusRetriggerSpins(DEFAULT_MATH_PROFILE, 1)).toBe(0);
    expect(resolveBonusRetriggerSpins(DEFAULT_MATH_PROFILE, 2)).toBe(5);
    expect(resolveBonusRetriggerSpins(DEFAULT_MATH_PROFILE, 3)).toBe(10);
    expect(resolveBonusRetriggerSpins(DEFAULT_MATH_PROFILE, 5)).toBe(10);
  });

  it('rejects invalid profile roots', () => {
    expect(() => parseMathProfile(null)).toThrow(/root must be an object/);
  });
});
