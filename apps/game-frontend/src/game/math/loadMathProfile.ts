import { SYMBOL_BY_ID, type SymbolId } from '../../config/symbols';
import mathProfileV1Json from './mathProfile.v1.json';

export type ScatterMatchKind = 'exactly' | 'atLeast';

export interface ScatterSpinRule {
  readonly match: ScatterMatchKind;
  readonly scatters: number;
  readonly spins: number;
}

export interface MathProfileRuntime {
  readonly version: string;
  readonly boardSize: number;
  readonly cascadeMaxSteps: number;
  /** Hard cap on bonus free-spin loop iterations (retrigger storms) per bonus entry. */
  readonly bonusMaxSpinIterations: number;
  /** Caps persisted bonus wild multiplier (prevents numeric blowups in long sessions). */
  readonly bonusGlobalMultCap: number;
  readonly wildSpreadChance: number;
  readonly wildSpawnMultMin: number;
  readonly wildSpawnMultMax: number;
  readonly paytablePerUnit: Readonly<Record<SymbolId, { readonly c3: number; readonly c4: number; readonly c5: number }>>;
  readonly reelStrips: readonly (readonly SymbolId[])[];
  readonly baseScatterTriggerMin: number;
  readonly baseFreeSpinRules: readonly ScatterSpinRule[];
  readonly bonusRetriggerRules: readonly ScatterSpinRule[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSymbolId(value: unknown): value is SymbolId {
  return typeof value === 'string' && value in SYMBOL_BY_ID;
}

function parseScatterRules(raw: unknown, label: string): readonly ScatterSpinRule[] {
  if (!Array.isArray(raw)) {
    throw new Error(`Math profile ${label} must be an array.`);
  }
  return raw.map((entry, index) => {
    if (!isRecord(entry)) {
      throw new Error(`Math profile ${label}[${index}] must be an object.`);
    }
    const matchRaw = entry.match;
    if (matchRaw !== 'exactly' && matchRaw !== 'atLeast') {
      throw new Error(`Math profile ${label}[${index}].match must be "exactly" or "atLeast".`);
    }
    const match: ScatterMatchKind = matchRaw;
    const scatters = entry.scatters;
    const spins = entry.spins;
    if (typeof scatters !== 'number' || !Number.isInteger(scatters) || scatters < 0) {
      throw new Error(`Math profile ${label}[${index}].scatters must be a non-negative integer.`);
    }
    if (typeof spins !== 'number' || !Number.isInteger(spins) || spins < 0) {
      throw new Error(`Math profile ${label}[${index}].spins must be a non-negative integer.`);
    }
    const rule: ScatterSpinRule = { match, scatters, spins };
    return rule;
  });
}

function parsePaytable(raw: unknown): Readonly<Record<SymbolId, { readonly c3: number; readonly c4: number; readonly c5: number }>> {
  if (!isRecord(raw)) {
    throw new Error('Math profile paytablePerUnit must be an object.');
  }
  const out = {} as Record<SymbolId, { c3: number; c4: number; c5: number }>;
  for (const key of Object.keys(SYMBOL_BY_ID) as SymbolId[]) {
    const cell = raw[key];
    if (!isRecord(cell)) {
      throw new Error(`Math profile paytablePerUnit.${key} must be an object.`);
    }
    for (const tier of ['c3', 'c4', 'c5'] as const) {
      const v = cell[tier];
      if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) {
        throw new Error(`Math profile paytablePerUnit.${key}.${tier} must be a non-negative finite number.`);
      }
    }
    out[key] = { c3: cell.c3 as number, c4: cell.c4 as number, c5: cell.c5 as number };
  }
  return out;
}

function parseReelStrips(raw: unknown, boardSize: number): readonly (readonly SymbolId[])[] {
  if (!Array.isArray(raw)) {
    throw new Error('Math profile reelStrips must be an array.');
  }
  if (raw.length !== boardSize) {
    throw new Error(`Math profile reelStrips must have length ${boardSize} (one strip per column).`);
  }
  return raw.map((strip, reelIndex) => {
    if (!Array.isArray(strip) || strip.length === 0) {
      throw new Error(`Math profile reelStrips[${reelIndex}] must be a non-empty array.`);
    }
    return strip.map((sym, symIndex) => {
      if (!isSymbolId(sym)) {
        throw new Error(
          `Math profile reelStrips[${reelIndex}][${symIndex}] is not a valid symbol id: ${String(sym)}`,
        );
      }
      return sym;
    });
  });
}

/** First matching rule wins (array order matters). */
export function resolveScatterSpins(rules: readonly ScatterSpinRule[], scatterCount: number): number {
  for (const rule of rules) {
    if (rule.match === 'exactly' && scatterCount === rule.scatters) {
      return rule.spins;
    }
    if (rule.match === 'atLeast' && scatterCount >= rule.scatters) {
      return rule.spins;
    }
  }
  return 0;
}

export function resolveBaseFreeSpins(profile: MathProfileRuntime, scatterCount: number): number {
  if (scatterCount < profile.baseScatterTriggerMin) {
    return 0;
  }
  return resolveScatterSpins(profile.baseFreeSpinRules, scatterCount);
}

export function resolveBonusRetriggerSpins(profile: MathProfileRuntime, scatterCount: number): number {
  return resolveScatterSpins(profile.bonusRetriggerRules, scatterCount);
}

export function parseMathProfile(raw: unknown): MathProfileRuntime {
  if (!isRecord(raw)) {
    throw new Error('Math profile root must be an object.');
  }
  const version = raw.version;
  if (typeof version !== 'string' || !version.trim()) {
    throw new Error('Math profile version must be a non-empty string.');
  }
  const boardSizeRaw = raw.boardSize;
  if (typeof boardSizeRaw !== 'number' || !Number.isInteger(boardSizeRaw) || boardSizeRaw < 3 || boardSizeRaw > 12) {
    throw new Error('Math profile boardSize must be an integer between 3 and 12.');
  }
  const boardSize = boardSizeRaw;
  const cascadeMaxStepsRaw = raw.cascadeMaxSteps;
  if (
    typeof cascadeMaxStepsRaw !== 'number' ||
    !Number.isInteger(cascadeMaxStepsRaw) ||
    cascadeMaxStepsRaw < 1 ||
    cascadeMaxStepsRaw > 20
  ) {
    throw new Error('Math profile cascadeMaxSteps must be an integer between 1 and 20.');
  }
  const cascadeMaxSteps = cascadeMaxStepsRaw;
  const wild = raw.wildSpread;
  if (!isRecord(wild)) {
    throw new Error('Math profile wildSpread must be an object.');
  }
  const chance = wild.chancePerCascadeWhenWildPresent;
  if (typeof chance !== 'number' || chance < 0 || chance > 1 || !Number.isFinite(chance)) {
    throw new Error('Math profile wildSpread.chancePerCascadeWhenWildPresent must be a number in [0, 1].');
  }
  const spawnMinRaw = wild.spawnMultMin;
  const spawnMaxRaw = wild.spawnMultMax;
  if (
    typeof spawnMinRaw !== 'number' ||
    typeof spawnMaxRaw !== 'number' ||
    !Number.isInteger(spawnMinRaw) ||
    !Number.isInteger(spawnMaxRaw) ||
    spawnMinRaw < 1 ||
    spawnMaxRaw < spawnMinRaw
  ) {
    throw new Error('Math profile wildSpread spawn mult bounds must be integers with max >= min >= 1.');
  }
  const spawnMin = spawnMinRaw;
  const spawnMax = spawnMaxRaw;
  const scatter = raw.scatter;
  if (!isRecord(scatter)) {
    throw new Error('Math profile scatter must be an object.');
  }
  const baseTriggerMinRaw = scatter.baseTriggerMin;
  if (typeof baseTriggerMinRaw !== 'number' || !Number.isInteger(baseTriggerMinRaw) || baseTriggerMinRaw < 1) {
    throw new Error('Math profile scatter.baseTriggerMin must be a positive integer.');
  }
  const baseTriggerMin = baseTriggerMinRaw;
  const baseFreeSpinRules = parseScatterRules(scatter.baseFreeSpins, 'scatter.baseFreeSpins');
  const bonusRetriggerRules = parseScatterRules(scatter.bonusRetrigger, 'scatter.bonusRetrigger');

  const paytablePerUnit = parsePaytable(raw.paytablePerUnit);
  const reelStrips = parseReelStrips(raw.reelStrips, boardSize);

  const bonusRaw = raw.bonus;
  let bonusMaxSpinIterations = 120;
  let bonusGlobalMultCap = 120;
  if (bonusRaw !== undefined) {
    if (!isRecord(bonusRaw)) {
      throw new Error('Math profile bonus must be an object when present.');
    }
    const maxIt = bonusRaw.maxSpinIterations;
    if (
      typeof maxIt !== 'number' ||
      !Number.isInteger(maxIt) ||
      maxIt < 1 ||
      maxIt > 50_000
    ) {
      throw new Error('Math profile bonus.maxSpinIterations must be an integer in [1, 50000].');
    }
    bonusMaxSpinIterations = maxIt;
    const multCap = bonusRaw.globalMultCap;
    if (multCap !== undefined) {
      if (typeof multCap !== 'number' || !Number.isInteger(multCap) || multCap < 1 || multCap > 100_000) {
        throw new Error('Math profile bonus.globalMultCap must be an integer in [1, 100000].');
      }
      bonusGlobalMultCap = multCap;
    }
  }

  return {
    version,
    boardSize,
    cascadeMaxSteps,
    bonusMaxSpinIterations,
    bonusGlobalMultCap,
    wildSpreadChance: chance,
    wildSpawnMultMin: spawnMin,
    wildSpawnMultMax: spawnMax,
    paytablePerUnit,
    reelStrips,
    baseScatterTriggerMin: baseTriggerMin,
    baseFreeSpinRules,
    bonusRetriggerRules,
  };
}

export const DEFAULT_MATH_PROFILE: MathProfileRuntime = parseMathProfile(mathProfileV1Json as unknown);
