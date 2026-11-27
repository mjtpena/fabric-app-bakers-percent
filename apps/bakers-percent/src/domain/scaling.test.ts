import { describe, expect, it } from 'vitest';

import type { RecipeLine, ScaleNote } from '../model';
import { MAX_ROUND_ERR, SUBLINEAR_EXPONENT } from './config';
import {
  computeBakersPercent,
  convertUnit,
  factorByPan,
  factorByPieces,
  factorByWeight,
  needsScaleTest,
  scaleRecipe,
} from './scaling';

const makeLine = (overrides: Partial<RecipeLine> & { id: string; ingredient: string; grams: number; role: RecipeLine['role'] }): RecipeLine => ({
  recipeId: 'r1',
  ownerSub: 'head-baker',
  scaling: 'linear',
  gramsPerMl: null,
  gramsPerCup: null,
  scaleResolution: 1,
  isEggBalance: false,
  ...overrides,
});

describe("Baker's Percent pure rules", () => {
  it('AC1: computes exact baker percent and hydration for the documented shortbread example', () => {
    const lines: RecipeLine[] = [
      makeLine({ id: 'l1', ingredient: 'All-purpose flour', grams: 300, role: 'flour' }),
      makeLine({ id: 'l2', ingredient: 'Unsalted butter', grams: 200, role: 'fat' }),
      makeLine({ id: 'l3', ingredient: 'Caster sugar', grams: 100, role: 'sugar' }),
    ];
    const bp = computeBakersPercent(lines);
    expect(bp.flourGrams).toBe(300);
    expect(bp.totalGrams).toBe(600);
    expect(bp.byLineId['l1']).toBeCloseTo(100, 1);
    expect(bp.byLineId['l2']).toBeCloseTo(66.7, 1);
    expect(bp.byLineId['l3']).toBeCloseTo(33.3, 1);
    expect(bp.hydrationPct).toBe(0);
  });

  it('computes hydration including 75% of egg mass', () => {
    const lines: RecipeLine[] = [
      makeLine({ id: 'f', ingredient: 'Bread flour', grams: 500, role: 'flour' }),
      makeLine({ id: 'w', ingredient: 'Whole milk', grams: 250, role: 'liquid' }),
      makeLine({ id: 'e', ingredient: 'Whole egg', grams: 100, role: 'egg' }),
    ];
    // (250 + 0.75 * 100) / 500 * 100 = 325 / 500 * 100 = 65%
    expect(computeBakersPercent(lines).hydrationPct).toBeCloseTo(65, 2);
  });

  it('AC3: scaling a 20 cm round pan to a 23 x 33 cm rectangular pan gives 2.42', () => {
    const ratio = factorByPan(
      { shape: 'round', lengthMm: 200 },
      { shape: 'rect', lengthMm: 230, widthMm: 330 },
    );
    expect(Number(ratio.toFixed(2))).toBe(2.42);
  });

  it('computes factor by pieces and by dough weight', () => {
    expect(factorByPieces(48, 25, 600)).toBeCloseTo(2, 4);
    expect(factorByWeight(1800, 600)).toBeCloseTo(3, 4);
  });

  it('AC2: 10x scale adjusts salt and leavener sublinearly (f^0.85) and warns test at scale first', () => {
    const lines: RecipeLine[] = [
      makeLine({ id: 'f', ingredient: 'Flour', grams: 300, role: 'flour' }),
      makeLine({ id: 's', ingredient: 'Fine sea salt', grams: 4, role: 'salt', scaling: 'sublinear', scaleResolution: 0.1 }),
      makeLine({ id: 'b', ingredient: 'Baking soda', grams: 3, role: 'leavener', scaling: 'sublinear', scaleResolution: 0.1 }),
    ];
    const res = scaleRecipe(lines, 10, []);
    const salt = res.lines.find((l) => l.line.id === 's')!;
    const soda = res.lines.find((l) => l.line.id === 'b')!;

    expect(salt.naiveGrams).toBe(40);
    expect(salt.adjustedGrams).toBeCloseTo(4 * Math.pow(10, SUBLINEAR_EXPONENT), 3);
    expect(salt.adjustedGrams).toBeLessThan(salt.naiveGrams);
    expect(salt.isSublinearAdjusted).toBe(true);

    expect(soda.naiveGrams).toBe(30);
    expect(soda.adjustedGrams).toBeCloseTo(3 * Math.pow(10, SUBLINEAR_EXPONENT), 3);
    expect(res.needsScaleTest).toBe(true);
  });

  it('clears test-at-scale warning when a good ScaleNote exists at >= 50% of factor', () => {
    const notes: ScaleNote[] = [
      {
        id: 'n1',
        recipeId: 'r1',
        authorSub: 'head-baker',
        authorName: 'Clara',
        factor: 6,
        outcome: 'good',
        note: 'Baked evenly',
        createdAt: '2026-11-20T00:00:00Z',
      },
    ];
    expect(needsScaleTest(10, notes)).toBe(false); // 6 >= 5
    expect(needsScaleTest(14, notes)).toBe(true); // 6 < 7
  });

  it('AC4: flags a line with rounding error > 3% and offers a nearby safe factor', () => {
    const lines: RecipeLine[] = [
      makeLine({ id: 'f', ingredient: 'Flour', grams: 300, role: 'flour', scaleResolution: 1 }),
      makeLine({ id: 's', ingredient: 'Cardamom', grams: 3, role: 'flavour', scaling: 'linear', scaleResolution: 1 }),
    ];
    // At factor 1.5, cardamom is 4.5 g -> rounds to 5 g -> error = 0.5 / 4.5 = 11.1% > 3%
    const res = scaleRecipe(lines, 1.5, []);
    const spice = res.lines.find((l) => l.line.id === 's')!;
    expect(spice.overLimit).toBe(true);
    expect(spice.roundErr).toBeGreaterThan(MAX_ROUND_ERR);
    expect(res.hasOverLimit).toBe(true);
    expect(res.suggestedFactor).not.toBeNull();

    // Verify the suggested factor actually resolves the rounding error
    const safeRes = scaleRecipe(lines, res.suggestedFactor!, []);
    expect(safeRes.hasOverLimit).toBe(false);
  });

  it('rounds eggs to nearest half egg (25 g) and moves delta to the balance liquid line', () => {
    const lines: RecipeLine[] = [
      makeLine({ id: 'f', ingredient: 'Flour', grams: 400, role: 'flour' }),
      makeLine({ id: 'm', ingredient: 'Whole milk', grams: 120, role: 'liquid', isEggBalance: true }),
      makeLine({ id: 'e', ingredient: 'Whole egg', grams: 50, role: 'egg' }),
    ];
    // At factor 1.3: raw egg = 65 g -> rounds to 75 g (1.5 eggs), delta = -10 g moved to milk (156 - 10 = 146 g)
    const res = scaleRecipe(lines, 1.3, []);
    const egg = res.lines.find((l) => l.line.id === 'e')!;
    const milk = res.lines.find((l) => l.line.id === 'm')!;
    expect(egg.roundedGrams).toBe(75);
    expect(egg.eggCount).toBe(1.5);
    expect(milk.eggBalanceDelta).toBeCloseTo(-10, 4);
    expect(milk.roundedGrams).toBe(146);
  });

  it('converts grams to oz, ml, and cups using line density', () => {
    const milk = makeLine({ id: 'm', ingredient: 'Milk', grams: 240, role: 'liquid', gramsPerMl: 1.03, gramsPerCup: 245 });
    expect(convertUnit(245, 'cup', milk).value).toBeCloseTo(1, 2);
    expect(convertUnit(103, 'ml', milk).value).toBeCloseTo(100, 1);
    expect(convertUnit(28.3495, 'oz', milk).value).toBeCloseTo(1, 2);
  });
});
