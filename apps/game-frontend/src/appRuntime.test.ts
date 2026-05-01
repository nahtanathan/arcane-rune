import { describe, expect, it } from 'vitest';
import { resolveAppRuntimeMode, resolvePlacementGridEnabled, resolveSplashEnabled } from './appRuntime';

describe('resolveSplashEnabled', () => {
  it('defaults to enabled in production mode', () => {
    expect(resolveSplashEnabled('', false)).toBe(true);
  });

  it('defaults to disabled in development mode', () => {
    expect(resolveSplashEnabled('', true)).toBe(false);
  });

  it('allows explicit query override to enabled', () => {
    expect(resolveSplashEnabled('?splash=true', true)).toBe(true);
  });

  it('allows explicit query override to disabled', () => {
    expect(resolveSplashEnabled('?splash=0', false)).toBe(false);
  });
});

describe('resolveAppRuntimeMode', () => {
  it('selects stake mode in production when Stake launch params are present', () => {
    expect(
      resolveAppRuntimeMode('?sessionID=s1&rgs_url=https%3A%2F%2Frgs.example.com', false),
    ).toBe('stake');
  });

  it('defaults to preview in production even if the query requests external mode', () => {
    expect(resolveAppRuntimeMode('?runtime=external', false)).toBe('preview');
  });

  it('defaults to preview in development when no runtime is requested', () => {
    expect(resolveAppRuntimeMode('', true)).toBe('preview');
  });

  it('prioritizes stake mode over external runtime when launch params are present', () => {
    expect(
      resolveAppRuntimeMode('?runtime=external&sessionID=s1&rgs_url=rgs.example.com', true),
    ).toBe('stake');
  });

  it('enables external mode in development for the external runtime query', () => {
    expect(resolveAppRuntimeMode('?runtime=external', true)).toBe('external');
  });

  it('supports the external-demo alias in development', () => {
    expect(resolveAppRuntimeMode('?runtime=external-demo', true)).toBe('external');
  });
});

describe('resolvePlacementGridEnabled', () => {
  it('stays disabled in production', () => {
    expect(resolvePlacementGridEnabled('?grid=1', false)).toBe(false);
  });

  it('enables the placement grid in development for grid=1', () => {
    expect(resolvePlacementGridEnabled('?grid=1', true)).toBe(true);
  });

  it('enables the placement grid in development for grid=placement', () => {
    expect(resolvePlacementGridEnabled('?grid=placement', true)).toBe(true);
  });

  it('stays disabled in development by default', () => {
    expect(resolvePlacementGridEnabled('', true)).toBe(false);
  });
});
