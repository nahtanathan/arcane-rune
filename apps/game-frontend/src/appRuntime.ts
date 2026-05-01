import type { GameRuntimeMode } from './game';
import { parseStakeLaunchParams } from './services/stakeEngine';

export function resolveAppRuntimeMode(search: string, isDev: boolean): GameRuntimeMode {
  if (parseStakeLaunchParams(search)) {
    return 'stake';
  }

  if (!isDev) {
    return 'preview';
  }

  const runtime = new URLSearchParams(search.startsWith('?') ? search : `?${search}`).get('runtime');
  if (runtime === 'external' || runtime === 'external-demo') {
    return 'external';
  }

  return 'preview';
}

export function resolvePlacementGridEnabled(search: string, isDev: boolean): boolean {
  if (!isDev) {
    return false;
  }

  const grid = new URLSearchParams(search).get('grid');
  return grid === '1' || grid === 'true' || grid === 'placement';
}

export function resolveSplashEnabled(search: string, isDev: boolean): boolean {
  const splash = new URLSearchParams(search).get('splash');
  if (splash === '0' || splash === 'false' || splash === 'off') {
    return false;
  }
  if (splash === '1' || splash === 'true' || splash === 'on') {
    return true;
  }
  return !isDev;
}
