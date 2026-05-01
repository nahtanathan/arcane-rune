import { describe, expect, it } from 'vitest';
import { normalizeRgsBaseUrl, parseStakeLaunchParams } from './stakeLaunchParams';

describe('normalizeRgsBaseUrl', () => {
  it('adds https when scheme is missing', () => {
    expect(normalizeRgsBaseUrl('rgs.example.com/path')).toBe('https://rgs.example.com/path');
  });

  it('strips trailing slashes', () => {
    expect(normalizeRgsBaseUrl('https://rgs.example.com///')).toBe('https://rgs.example.com');
  });
});

describe('parseStakeLaunchParams', () => {
  it('returns null without sessionID', () => {
    expect(parseStakeLaunchParams('?rgs_url=https%3A%2F%2Frgs.example.com')).toBeNull();
  });

  it('returns null without rgs_url', () => {
    expect(parseStakeLaunchParams('?sessionID=abc')).toBeNull();
  });

  it('parses required launch fields', () => {
    const ctx = parseStakeLaunchParams('?sessionID=s1&rgs_url=https%3A%2F%2Frgs.example.com');
    expect(ctx).not.toBeNull();
    expect(ctx!.sessionId).toBe('s1');
    expect(ctx!.rgsBaseUrl).toBe('https://rgs.example.com');
    expect(ctx!.language).toBe('en');
    expect(ctx!.playMode).toBe('BASE');
  });

  it('reads lang alias and optional params', () => {
    const ctx = parseStakeLaunchParams(
      '?sessionID=x&rgs_url=rgs.example.com&lang=de&device=desktop&currency=USD&mode=BONUS',
    );
    expect(ctx!.language).toBe('de');
    expect(ctx!.device).toBe('desktop');
    expect(ctx!.currency).toBe('USD');
    expect(ctx!.playMode).toBe('BONUS');
  });
});
