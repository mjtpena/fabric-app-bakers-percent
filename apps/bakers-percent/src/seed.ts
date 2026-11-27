import type { DataStore } from '@x10/shared/data';
import type { SeedContext } from '@x10/shared/runtime';

import type { IngredientRole, PanShape, RecipeKind, ScalingMode, Schema } from './model';

interface SeedLineSpec {
  ingredient: string;
  grams: number;
  role: IngredientRole;
  scaling?: ScalingMode;
  gramsPerMl?: number;
  gramsPerCup?: number;
  scaleResolution?: number;
  isEggBalance?: boolean;
}

interface SeedRecipeSpec {
  key: string;
  name: string;
  ownerSub: string;
  ownerName: string;
  kind: RecipeKind;
  yieldCount: number;
  pieceGrams: number;
  panShape: PanShape;
  panLengthMm: number | null;
  panWidthMm: number | null;
  bakeMinutes: number;
  bakeTempC: number;
  testedAtScale: boolean;
  notes: string;
  lines: SeedLineSpec[];
}

const RECIPES: SeedRecipeSpec[] = [
  {
    key: 'shortbread',
    name: 'Winter Spiced Shortbread',
    ownerSub: 'head-baker',
    ownerName: 'Clara Lindqvist',
    kind: 'cookie',
    yieldCount: 24,
    pieceGrams: 26,
    panShape: 'rect',
    panLengthMm: 230,
    panWidthMm: 330,
    bakeMinutes: 18,
    bakeTempC: 165,
    testedAtScale: true,
    notes: 'Classic 3-2-1 shortbread base with toasted oat flour and flaky salt.',
    lines: [
      { ingredient: 'All-purpose flour', grams: 270, role: 'flour', gramsPerCup: 125, scaleResolution: 1 },
      { ingredient: 'Toasted oat flour', grams: 30, role: 'flour', gramsPerCup: 100, scaleResolution: 1 },
      { ingredient: 'Unsalted cultured butter', grams: 200, role: 'fat', gramsPerCup: 227, scaleResolution: 1 },
      { ingredient: 'Caster sugar', grams: 100, role: 'sugar', gramsPerCup: 200, scaleResolution: 1 },
      { ingredient: 'Fine sea salt', grams: 3.5, role: 'salt', scaling: 'sublinear', scaleResolution: 0.1 },
      { ingredient: 'Vanilla bean paste', grams: 6, role: 'flavour', scaling: 'sublinear', gramsPerMl: 1.15, scaleResolution: 0.5 },
      { ingredient: 'Orange zest', grams: 4, role: 'flavour', scaling: 'sublinear', scaleResolution: 0.5 },
      { ingredient: 'Demerara finishing sugar', grams: 12, role: 'inclusion', scaleResolution: 1 },
    ],
  },
  {
    key: 'ginger',
    name: 'Molasses Ginger Snaps',
    ownerSub: 'baker-1',
    ownerName: 'Mateo Alvarez',
    kind: 'cookie',
    yieldCount: 30,
    pieceGrams: 28,
    panShape: 'none',
    panLengthMm: null,
    panWidthMm: null,
    bakeMinutes: 11,
    bakeTempC: 175,
    testedAtScale: false,
    notes: 'High-spice fair cookie. Watch salt and baking soda above 4x.',
    lines: [
      { ingredient: 'All-purpose flour', grams: 340, role: 'flour', gramsPerCup: 125, scaleResolution: 1 },
      { ingredient: 'Dark muscovado sugar', grams: 150, role: 'sugar', gramsPerCup: 210, scaleResolution: 1 },
      { ingredient: 'Unsalted butter', grams: 140, role: 'fat', gramsPerCup: 227, scaleResolution: 1 },
      { ingredient: 'Blackstrap molasses', grams: 85, role: 'liquid', gramsPerMl: 1.4, gramsPerCup: 340, scaleResolution: 1, isEggBalance: true },
      { ingredient: 'Whole egg', grams: 50, role: 'egg', scaleResolution: 1 },
      { ingredient: 'Ground ginger', grams: 8, role: 'flavour', scaling: 'sublinear', scaleResolution: 0.5 },
      { ingredient: 'Ceylon cinnamon', grams: 4, role: 'flavour', scaling: 'sublinear', scaleResolution: 0.5 },
      { ingredient: 'Baking soda', grams: 5, role: 'leavener', scaling: 'sublinear', scaleResolution: 0.1 },
      { ingredient: 'Fine sea salt', grams: 4.5, role: 'salt', scaling: 'sublinear', scaleResolution: 0.1 },
    ],
  },
  {
    key: 'oat',
    name: 'Brown-Butter Oat Rounds',
    ownerSub: 'baker-2',
    ownerName: 'Priya Nair',
    kind: 'cookie',
    yieldCount: 28,
    pieceGrams: 32,
    panShape: 'none',
    panLengthMm: null,
    panWidthMm: null,
    bakeMinutes: 13,
    bakeTempC: 180,
    testedAtScale: false,
    notes: 'Awaiting head baker sign-off after 4x deck-oven trial.',
    lines: [
      { ingredient: 'Bread flour', grams: 240, role: 'flour', gramsPerCup: 130, scaleResolution: 1 },
      { ingredient: 'Rolled oats', grams: 160, role: 'inclusion', gramsPerCup: 90, scaleResolution: 1 },
      { ingredient: 'Browned butter', grams: 180, role: 'fat', gramsPerCup: 220, scaleResolution: 1 },
      { ingredient: 'Light brown sugar', grams: 170, role: 'sugar', gramsPerCup: 205, scaleResolution: 1 },
      { ingredient: 'Whole egg', grams: 50, role: 'egg', scaleResolution: 1 },
      { ingredient: 'Whole milk', grams: 30, role: 'liquid', gramsPerMl: 1.03, gramsPerCup: 245, scaleResolution: 1, isEggBalance: true },
      { ingredient: 'Baking powder', grams: 4, role: 'leavener', scaling: 'sublinear', scaleResolution: 0.1 },
      { ingredient: 'Kosher salt', grams: 4, role: 'salt', scaling: 'sublinear', scaleResolution: 0.1 },
      { ingredient: 'Cardamom', grams: 3, role: 'flavour', scaling: 'linear', scaleResolution: 1 },
    ],
  },
  {
    key: 'brownie',
    name: 'Espresso Fudge Brownie Bars',
    ownerSub: 'head-baker',
    ownerName: 'Clara Lindqvist',
    kind: 'bar',
    yieldCount: 16,
    pieceGrams: 58,
    panShape: 'round',
    panLengthMm: 200,
    panWidthMm: 200,
    bakeMinutes: 28,
    bakeTempC: 170,
    testedAtScale: true,
    notes: 'Base formula fits a 20 cm round tin; scale 2.42x for a 23 x 33 cm slab.',
    lines: [
      { ingredient: 'All-purpose flour', grams: 130, role: 'flour', gramsPerCup: 125, scaleResolution: 1 },
      { ingredient: 'Dutch-process cocoa', grams: 55, role: 'flour', gramsPerCup: 85, scaleResolution: 1 },
      { ingredient: 'Dark chocolate 70%', grams: 180, role: 'inclusion', scaleResolution: 1 },
      { ingredient: 'Unsalted butter', grams: 160, role: 'fat', gramsPerCup: 227, scaleResolution: 1 },
      { ingredient: 'Caster sugar', grams: 240, role: 'sugar', gramsPerCup: 200, scaleResolution: 1 },
      { ingredient: 'Whole eggs', grams: 150, role: 'egg', scaleResolution: 1 },
      { ingredient: 'Brewed espresso', grams: 30, role: 'liquid', gramsPerMl: 1, scaleResolution: 1, isEggBalance: true },
      { ingredient: 'Fine sea salt', grams: 3, role: 'salt', scaling: 'sublinear', scaleResolution: 0.1 },
    ],
  },
  {
    key: 'stollen',
    name: 'Cardamom Marzipan Stollen',
    ownerSub: 'head-baker',
    ownerName: 'Clara Lindqvist',
    kind: 'dough',
    yieldCount: 2,
    pieceGrams: 680,
    panShape: 'none',
    panLengthMm: null,
    panWidthMm: null,
    bakeMinutes: 42,
    bakeTempC: 180,
    testedAtScale: true,
    notes: 'Enriched holiday yeast dough with macerated citrus peel and almonds.',
    lines: [
      { ingredient: 'Strong bread flour', grams: 500, role: 'flour', gramsPerCup: 130, scaleResolution: 1 },
      { ingredient: 'Whole milk', grams: 185, role: 'liquid', gramsPerMl: 1.03, gramsPerCup: 245, scaleResolution: 1, isEggBalance: true },
      { ingredient: 'Unsalted butter', grams: 175, role: 'fat', gramsPerCup: 227, scaleResolution: 1 },
      { ingredient: 'Caster sugar', grams: 75, role: 'sugar', gramsPerCup: 200, scaleResolution: 1 },
      { ingredient: 'Whole egg', grams: 50, role: 'egg', scaleResolution: 1 },
      { ingredient: 'Instant dry yeast', grams: 9, role: 'leavener', scaling: 'sublinear', scaleResolution: 0.1 },
      { ingredient: 'Fine sea salt', grams: 8, role: 'salt', scaling: 'sublinear', scaleResolution: 0.1 },
      { ingredient: 'Ground cardamom', grams: 4, role: 'flavour', scaling: 'sublinear', scaleResolution: 0.1 },
      { ingredient: 'Candied citrus & sultanas', grams: 260, role: 'inclusion', scaleResolution: 1 },
      { ingredient: 'Toasted slivered almonds', grams: 90, role: 'inclusion', scaleResolution: 1 },
    ],
  },
  {
    key: 'sourdough',
    name: 'Country Hearth Boule',
    ownerSub: 'baker-1',
    ownerName: 'Mateo Alvarez',
    kind: 'bread',
    yieldCount: 2,
    pieceGrams: 890,
    panShape: 'none',
    panLengthMm: null,
    panWidthMm: null,
    bakeMinutes: 38,
    bakeTempC: 235,
    testedAtScale: true,
    notes: '74% hydration country loaf with 15% stone-ground rye.',
    lines: [
      { ingredient: 'High-extraction bread flour', grams: 850, role: 'flour', gramsPerCup: 130, scaleResolution: 1 },
      { ingredient: 'Stone-ground rye flour', grams: 150, role: 'flour', gramsPerCup: 110, scaleResolution: 1 },
      { ingredient: 'Filtered water', grams: 740, role: 'liquid', gramsPerMl: 1, gramsPerCup: 240, scaleResolution: 1 },
      { ingredient: 'Fine sea salt', grams: 20, role: 'salt', scaling: 'sublinear', scaleResolution: 0.5 },
      { ingredient: 'Active levain', grams: 180, role: 'leavener', scaling: 'linear', scaleResolution: 1 },
      { ingredient: 'Diastatic malt', grams: 5, role: 'flavour', scaling: 'sublinear', scaleResolution: 0.5 },
      { ingredient: 'Toasted sesame seeds', grams: 45, role: 'inclusion', scaleResolution: 1 },
      { ingredient: 'Rice flour (dusting)', grams: 15, role: 'flour', scaling: 'fixed', scaleResolution: 1 },
    ],
  },
  {
    key: 'almond-cake',
    name: 'Polenta & Clementine Cake',
    ownerSub: 'baker-2',
    ownerName: 'Priya Nair',
    kind: 'cake',
    yieldCount: 12,
    pieceGrams: 85,
    panShape: 'round',
    panLengthMm: 230,
    panWidthMm: 230,
    bakeMinutes: 45,
    bakeTempC: 170,
    testedAtScale: false,
    notes: 'Tender olive-oil citrus cake for 23 cm springform.',
    lines: [
      { ingredient: 'Fine polenta', grams: 160, role: 'flour', gramsPerCup: 165, scaleResolution: 1 },
      { ingredient: 'Almond meal', grams: 200, role: 'flour', gramsPerCup: 112, scaleResolution: 1 },
      { ingredient: 'Extra-virgin olive oil', grams: 175, role: 'fat', gramsPerMl: 0.91, gramsPerCup: 215, scaleResolution: 1 },
      { ingredient: 'Caster sugar', grams: 190, role: 'sugar', gramsPerCup: 200, scaleResolution: 1 },
      { ingredient: 'Whole eggs', grams: 200, role: 'egg', scaleResolution: 1 },
      { ingredient: 'Clementine juice', grams: 90, role: 'liquid', gramsPerMl: 1.04, gramsPerCup: 248, scaleResolution: 1, isEggBalance: true },
      { ingredient: 'Baking powder', grams: 8, role: 'leavener', scaling: 'sublinear', scaleResolution: 0.1 },
      { ingredient: 'Fine sea salt', grams: 3, role: 'salt', scaling: 'sublinear', scaleResolution: 0.1 },
    ],
  },
  {
    key: 'brioche',
    name: 'Orange-Blossom Brioche',
    ownerSub: 'head-baker',
    ownerName: 'Clara Lindqvist',
    kind: 'dough',
    yieldCount: 12,
    pieceGrams: 95,
    panShape: 'rect',
    panLengthMm: 240,
    panWidthMm: 330,
    bakeMinutes: 26,
    bakeTempC: 185,
    testedAtScale: true,
    notes: '50% butter enriched dough for morning buns and holiday wreaths.',
    lines: [
      { ingredient: 'Strong bread flour', grams: 500, role: 'flour', gramsPerCup: 130, scaleResolution: 1 },
      { ingredient: 'Unsalted butter', grams: 250, role: 'fat', gramsPerCup: 227, scaleResolution: 1 },
      { ingredient: 'Whole eggs', grams: 250, role: 'egg', scaleResolution: 1 },
      { ingredient: 'Whole milk', grams: 60, role: 'liquid', gramsPerMl: 1.03, gramsPerCup: 245, scaleResolution: 1, isEggBalance: true },
      { ingredient: 'Caster sugar', grams: 60, role: 'sugar', gramsPerCup: 200, scaleResolution: 1 },
      { ingredient: 'Fine sea salt', grams: 10, role: 'salt', scaling: 'sublinear', scaleResolution: 0.1 },
      { ingredient: 'Instant dry yeast', grams: 7, role: 'leavener', scaling: 'sublinear', scaleResolution: 0.1 },
      { ingredient: 'Orange blossom water', grams: 10, role: 'flavour', scaling: 'sublinear', gramsPerMl: 1, scaleResolution: 0.5 },
    ],
  },
];

export async function seed(store: DataStore<Schema>, ctx: SeedContext): Promise<void> {
  const todayIso = ctx.now.toISOString().slice(0, 10);
  const daysAgo = (n: number) => new Date(ctx.now.getTime() - n * 86_400_000).toISOString();

  const recipeIds: Record<string, string> = {};

  for (const spec of RECIPES) {
    const rec = await store.repo('Recipe').create({
      name: spec.name,
      ownerSub: spec.ownerSub,
      ownerName: spec.ownerName,
      kind: spec.kind,
      yieldCount: spec.yieldCount,
      pieceGrams: spec.pieceGrams,
      panShape: spec.panShape,
      panLengthMm: spec.panLengthMm,
      panWidthMm: spec.panWidthMm,
      bakeMinutes: spec.bakeMinutes,
      bakeTempC: spec.bakeTempC,
      testedAtScale: spec.testedAtScale,
      notes: spec.notes,
    });
    recipeIds[spec.key] = rec.id;

    for (const line of spec.lines) {
      await store.repo('RecipeLine').create({
        recipeId: rec.id,
        ownerSub: spec.ownerSub,
        ingredient: line.ingredient,
        grams: line.grams,
        role: line.role,
        scaling: line.scaling ?? 'linear',
        gramsPerMl: line.gramsPerMl ?? null,
        gramsPerCup: line.gramsPerCup ?? null,
        scaleResolution: line.scaleResolution ?? 1,
        isEggBalance: line.isEggBalance ?? false,
      });
    }
  }

  // Three planned/recent batches
  await store.repo('Batch').create({
    recipeId: recipeIds['shortbread']!,
    ownerSub: 'head-baker',
    bakerSub: 'head-baker',
    targetPieces: 144,
    factor: 6,
    producedOn: todayIso,
    notes: 'School winter fair tin run — 6x tested formula.',
  });
  await store.repo('Batch').create({
    recipeId: recipeIds['ginger']!,
    ownerSub: 'baker-1',
    bakerSub: 'baker-1',
    targetPieces: 300,
    factor: 10,
    producedOn: todayIso,
    notes: 'Fair stand 10x scale — needs sublinear salt & soda check.',
  });
  await store.repo('Batch').create({
    recipeId: recipeIds['oat']!,
    ownerSub: 'baker-2',
    bakerSub: 'baker-2',
    targetPieces: 42,
    factor: 1.5,
    producedOn: todayIso,
    notes: 'Afternoon cafe tray — cardamom rounds with >3% error at 1.5x.',
  });

  // Scale notes: shortbread good at 6x, ginger salty at 8x
  await store.repo('ScaleNote').create({
    recipeId: recipeIds['shortbread']!,
    authorSub: 'head-baker',
    authorName: 'Clara Lindqvist',
    factor: 6,
    outcome: 'good',
    note: 'Clean snap, zero spread. Sublinear salt at 0.85 exponent was spot on.',
    createdAt: daysAgo(5),
  });
  await store.repo('ScaleNote').create({
    recipeId: recipeIds['ginger']!,
    authorSub: 'baker-1',
    authorName: 'Mateo Alvarez',
    factor: 8,
    outcome: 'salty',
    note: 'Linear salt multiplication made the 8x batch noticeably salty; switch to sublinear.',
    createdAt: daysAgo(3),
  });
  await store.repo('ScaleNote').create({
    recipeId: recipeIds['brownie']!,
    authorSub: 'head-baker',
    authorName: 'Clara Lindqvist',
    factor: 2.42,
    outcome: 'good',
    note: '20 cm round scaled cleanly to 23 x 33 cm slab at 2.42x.',
    createdAt: daysAgo(2),
  });
}
