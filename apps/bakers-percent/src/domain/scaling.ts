import type { PanShape, Recipe, RecipeLine, ScaleNote, ScalingMode } from '../model';
import {
  EGG_HYDRATION_FACTOR,
  GRAMS_PER_OZ,
  MAX_ROUND_ERR,
  SUBLINEAR_EXPONENT,
  SUBLINEAR_THRESHOLD,
  TESTED_MIN_RATIO,
  UNTESTED_FACTOR,
  WHOLE_EGG_GRAMS,
} from './config';

export type DisplayUnit = 'g' | 'ml' | 'cup' | 'oz';

export interface BakersPercentSummary {
  flourGrams: number;
  totalGrams: number;
  liquidGrams: number;
  eggGrams: number;
  hydrationPct: number;
  byLineId: Record<string, number>;
}

export interface ScaledLine {
  line: RecipeLine;
  bakersPct: number;
  naiveGrams: number;
  adjustedGrams: number;
  roundedGrams: number;
  eggCount: number | null;
  eggBalanceDelta: number;
  roundErr: number;
  overLimit: boolean;
  isSublinearAdjusted: boolean;
}

export interface ScaleResult {
  factor: number;
  baseTotalGrams: number;
  naiveTotalGrams: number;
  adjustedTotalGrams: number;
  roundedTotalGrams: number;
  totalRoundErr: number;
  hasOverLimit: boolean;
  suggestedFactor: number | null;
  needsScaleTest: boolean;
  hydrationPct: number;
  lines: ScaledLine[];
}

export function roundToResolution(value: number, resolution: number): number {
  const step = resolution > 0 ? resolution : 1;
  const rounded = Math.round(value / step) * step;
  return Number(rounded.toFixed(4));
}

export function roundError(raw: number, rounded: number): number {
  if (raw <= 0) return 0;
  return Math.abs(rounded - raw) / raw;
}

/** Rule 1: Baker's percent and hydration. */
export function computeBakersPercent(lines: RecipeLine[]): BakersPercentSummary {
  let flourGrams = 0;
  let totalGrams = 0;
  let liquidGrams = 0;
  let eggGrams = 0;

  for (const line of lines) {
    totalGrams += line.grams;
    if (line.role === 'flour') flourGrams += line.grams;
    if (line.role === 'liquid') liquidGrams += line.grams;
    if (line.role === 'egg') eggGrams += line.grams;
  }

  const hydrationPct =
    flourGrams > 0 ? ((liquidGrams + EGG_HYDRATION_FACTOR * eggGrams) / flourGrams) * 100 : 0;

  const byLineId: Record<string, number> = {};
  for (const line of lines) {
    byLineId[line.id] = flourGrams > 0 ? (line.grams / flourGrams) * 100 : 0;
  }

  return { flourGrams, totalGrams, liquidGrams, eggGrams, hydrationPct, byLineId };
}

/** Rule 2: Scale factor by pieces, weight, or pan area ratio. */
export function factorByPieces(targetPieces: number, pieceGrams: number, baseDoughGrams: number): number {
  if (baseDoughGrams <= 0 || targetPieces <= 0 || pieceGrams <= 0) return 1;
  return (targetPieces * pieceGrams) / baseDoughGrams;
}

export function factorByWeight(targetGrams: number, baseDoughGrams: number): number {
  if (baseDoughGrams <= 0 || targetGrams <= 0) return 1;
  return targetGrams / baseDoughGrams;
}

export function panAreaMm2(shape: PanShape | null | undefined, lengthMm: number | null | undefined, widthMm: number | null | undefined): number {
  if (!shape || shape === 'none' || !lengthMm || lengthMm <= 0) return 0;
  if (shape === 'round') {
    const r = lengthMm / 2;
    return Math.PI * r * r;
  }
  const w = widthMm && widthMm > 0 ? widthMm : lengthMm;
  return lengthMm * w;
}

export function factorByPan(
  from: { shape: PanShape; lengthMm: number; widthMm?: number | null },
  to: { shape: PanShape; lengthMm: number; widthMm?: number | null },
): number {
  const fromArea = panAreaMm2(from.shape, from.lengthMm, from.widthMm);
  const toArea = panAreaMm2(to.shape, to.lengthMm, to.widthMm);
  if (fromArea <= 0 || toArea <= 0) return 1;
  return toArea / fromArea;
}

/** Rule 3: Effective multiplier for linear, sublinear, or fixed lines. */
export function effectiveMultiplier(scaling: ScalingMode, factor: number): number {
  if (scaling === 'fixed') return 1;
  if (scaling === 'sublinear' && factor > SUBLINEAR_THRESHOLD) {
    return Math.pow(factor, SUBLINEAR_EXPONENT);
  }
  return factor;
}

export function needsScaleTest(factor: number, notes: ScaleNote[]): boolean {
  if (factor <= UNTESTED_FACTOR) return false;
  const required = factor * TESTED_MIN_RATIO;
  return !notes.some((n) => n.outcome === 'good' && n.factor >= required);
}

function evaluateLinesAtFactor(lines: RecipeLine[], factor: number): {
  scaled: ScaledLine[];
  baseTotalGrams: number;
  naiveTotalGrams: number;
  adjustedTotalGrams: number;
  roundedTotalGrams: number;
  totalRoundErr: number;
  hasOverLimit: boolean;
  hydrationPct: number;
} {
  const bp = computeBakersPercent(lines);
  const balanceLineId =
    lines.find((l) => l.isEggBalance)?.id ??
    lines.find((l) => l.role === 'liquid')?.id ??
    null;

  // First pass: compute raw adjusted grams and egg-rounding delta.
  let eggDeltaToBalance = 0;
  const prelim = lines.map((line) => {
    const naiveGrams = line.grams * factor;
    const mult = effectiveMultiplier(line.scaling, factor);
    const adjustedGrams = line.grams * mult;
    const isSublinearAdjusted = line.scaling === 'sublinear' && factor > SUBLINEAR_THRESHOLD;

    if (line.role === 'egg') {
      const halfEgg = WHOLE_EGG_GRAMS / 2;
      const eggRounded = roundToResolution(adjustedGrams, halfEgg);
      eggDeltaToBalance += adjustedGrams - eggRounded;
      return {
        line,
        naiveGrams,
        adjustedGrams,
        eggRounded,
        eggCount: eggRounded / WHOLE_EGG_GRAMS,
        isSublinearAdjusted,
      };
    }

    return {
      line,
      naiveGrams,
      adjustedGrams,
      eggRounded: null as number | null,
      eggCount: null as number | null,
      isSublinearAdjusted,
    };
  });

  // Second pass: apply egg balance delta to designated liquid line and round to scaleResolution.
  let naiveTotalGrams = 0;
  let adjustedTotalGrams = 0;
  let roundedTotalGrams = 0;
  let hasOverLimit = false;
  let scaledFlour = 0;
  let scaledLiquid = 0;
  let scaledEgg = 0;

  const scaled: ScaledLine[] = prelim.map((p) => {
    const eggBalanceDelta = p.line.id === balanceLineId ? eggDeltaToBalance : 0;
    const targetGrams = Math.max(0, p.adjustedGrams + eggBalanceDelta);
    const roundedGrams =
      p.eggRounded !== null
        ? p.eggRounded
        : roundToResolution(targetGrams, p.line.scaleResolution);
    const err = roundError(targetGrams, roundedGrams);
    const overLimit = err > MAX_ROUND_ERR;
    if (overLimit) hasOverLimit = true;

    naiveTotalGrams += p.naiveGrams;
    adjustedTotalGrams += targetGrams;
    roundedTotalGrams += roundedGrams;

    if (p.line.role === 'flour') scaledFlour += roundedGrams;
    if (p.line.role === 'liquid') scaledLiquid += roundedGrams;
    if (p.line.role === 'egg') scaledEgg += roundedGrams;

    return {
      line: p.line,
      bakersPct: bp.byLineId[p.line.id] ?? 0,
      naiveGrams: p.naiveGrams,
      adjustedGrams: targetGrams,
      roundedGrams,
      eggCount: p.eggCount,
      eggBalanceDelta,
      roundErr: err,
      overLimit,
      isSublinearAdjusted: p.isSublinearAdjusted,
    };
  });

  const totalRoundErr = roundError(adjustedTotalGrams, roundedTotalGrams);
  const hydrationPct =
    scaledFlour > 0 ? ((scaledLiquid + EGG_HYDRATION_FACTOR * scaledEgg) / scaledFlour) * 100 : 0;

  return {
    scaled,
    baseTotalGrams: bp.totalGrams,
    naiveTotalGrams,
    adjustedTotalGrams,
    roundedTotalGrams,
    totalRoundErr,
    hasOverLimit,
    hydrationPct,
  };
}

/** Rule 4: Search nearby factors for the closest one keeping every line within MAX_ROUND_ERR. */
export function findNearestSafeFactor(lines: RecipeLine[], factor: number): number | null {
  if (lines.length === 0 || factor <= 0) return null;
  const minF = Math.max(0.25, factor * 0.6);
  const maxF = factor * 1.5;
  let best: number | null = null;
  let bestDist = Infinity;

  for (let f = Math.round(minF * 20) / 20; f <= maxF + 1e-6; f = Number((f + 0.05).toFixed(2))) {
    if (Math.abs(f - factor) < 1e-4) continue;
    const res = evaluateLinesAtFactor(lines, f);
    if (!res.hasOverLimit) {
      const dist = Math.abs(f - factor);
      if (dist < bestDist) {
        bestDist = dist;
        best = f;
      }
    }
  }
  return best;
}

/** Complete scale calculation combining Rules 1, 3, 4, and 5. */
export function scaleRecipe(lines: RecipeLine[], factor: number, notes: ScaleNote[]): ScaleResult {
  const safeFactor = factor > 0 && Number.isFinite(factor) ? factor : 1;
  const evalRes = evaluateLinesAtFactor(lines, safeFactor);
  const suggestedFactor = evalRes.hasOverLimit ? findNearestSafeFactor(lines, safeFactor) : null;

  return {
    factor: safeFactor,
    baseTotalGrams: evalRes.baseTotalGrams,
    naiveTotalGrams: evalRes.naiveTotalGrams,
    adjustedTotalGrams: evalRes.adjustedTotalGrams,
    roundedTotalGrams: evalRes.roundedTotalGrams,
    totalRoundErr: evalRes.totalRoundErr,
    hasOverLimit: evalRes.hasOverLimit,
    suggestedFactor,
    needsScaleTest: needsScaleTest(safeFactor, notes),
    hydrationPct: evalRes.hydrationPct,
    lines: evalRes.scaled,
  };
}

/** Rule 5: Unit conversion between g, ml, cup, and oz. */
export function convertUnit(grams: number, unit: DisplayUnit, line: RecipeLine): { value: number; unit: string; formatted: string } {
  if (unit === 'oz') {
    const oz = grams / GRAMS_PER_OZ;
    return { value: oz, unit: 'oz', formatted: `${oz.toFixed(2)} oz` };
  }
  if (unit === 'ml' && line.gramsPerMl && line.gramsPerMl > 0) {
    const ml = grams / line.gramsPerMl;
    return { value: ml, unit: 'ml', formatted: `${ml < 10 ? ml.toFixed(1) : Math.round(ml)} ml` };
  }
  if (unit === 'cup' && line.gramsPerCup && line.gramsPerCup > 0) {
    const cups = grams / line.gramsPerCup;
    return { value: cups, unit: 'cup', formatted: `${cups.toFixed(2)} cup` };
  }
  const decimals = line.scaleResolution < 1 ? 1 : 0;
  return { value: grams, unit: 'g', formatted: `${grams.toFixed(decimals)} g` };
}

export function formatGrams(grams: number, resolution = 1): string {
  const decimals = resolution < 1 ? 1 : 0;
  return `${grams.toFixed(decimals)} g`;
}

export function recipeBaseGrams(lines: RecipeLine[]): number {
  return lines.reduce((sum, l) => sum + l.grams, 0);
}

export function estimatePieces(totalGrams: number, recipe: Recipe): number {
  if (recipe.pieceGrams <= 0) return recipe.yieldCount;
  return Math.max(1, Math.round(totalGrams / recipe.pieceGrams));
}
