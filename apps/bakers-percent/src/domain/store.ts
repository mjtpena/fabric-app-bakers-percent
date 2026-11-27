import type { DataStore } from '@x10/shared/data';
import { PermissionError, RuleError } from '@x10/shared/data';
import type { Person } from '@x10/shared/identity';

import {
  limits,
  type Batch,
  type IngredientRole,
  type PanShape,
  type Recipe,
  type RecipeKind,
  type RecipeLine,
  type ScaleNote,
  type ScaleOutcome,
  type ScalingMode,
  type Schema,
} from '../model';

export interface BenchSnapshot {
  recipes: Recipe[];
  lines: RecipeLine[];
  batches: Batch[];
  notes: ScaleNote[];
}

export async function loadBench(store: DataStore<Schema>): Promise<BenchSnapshot> {
  const [recipes, lines, batches, notes] = await Promise.all([
    store.repo('Recipe').list(),
    store.repo('RecipeLine').list(),
    store.repo('Batch').list(),
    store.repo('ScaleNote').list(),
  ]);
  recipes.sort((a, b) => a.name.localeCompare(b.name));
  notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  batches.sort((a, b) => (b.producedOn ?? '').localeCompare(a.producedOn ?? ''));
  return { recipes, lines, batches, notes };
}

export async function createRecipe(
  store: DataStore<Schema>,
  user: Person,
  input: {
    name: string;
    kind: RecipeKind;
    yieldCount: number;
    pieceGrams: number;
    panShape: PanShape;
    panLengthMm: number | null;
    panWidthMm: number | null;
    bakeMinutes: number;
    bakeTempC: number;
    notes: string | null;
  },
): Promise<Recipe> {
  const name = input.name.trim();
  if (name.length < limits.recipeName.min || name.length > limits.recipeName.max) {
    throw new RuleError(`Recipe name must be ${limits.recipeName.min}–${limits.recipeName.max} characters.`);
  }
  if (input.yieldCount < 1 || input.pieceGrams < 1) {
    throw new RuleError('Yield count and piece weight must be positive numbers.');
  }
  return store.repo('Recipe').create({
    name,
    ownerSub: user.sub,
    ownerName: user.displayName,
    kind: input.kind,
    yieldCount: Math.round(input.yieldCount),
    pieceGrams: Math.round(input.pieceGrams),
    panShape: input.panShape,
    panLengthMm: input.panLengthMm,
    panWidthMm: input.panWidthMm,
    bakeMinutes: Math.round(input.bakeMinutes),
    bakeTempC: Math.round(input.bakeTempC),
    testedAtScale: false,
    notes: input.notes?.trim() ? input.notes.trim().slice(0, limits.recipeNotes.max) : null,
  });
}

export async function signOffTestedAtScale(
  store: DataStore<Schema>,
  user: Person,
  recipe: Recipe,
  tested: boolean,
): Promise<Recipe> {
  if (!user.isAdmin) {
    throw new PermissionError('Only the Head baker can sign off recipes as tested at scale.');
  }
  return store.repo('Recipe').update(recipe.id, { testedAtScale: tested });
}

export async function addRecipeLine(
  store: DataStore<Schema>,
  user: Person,
  recipe: Recipe,
  input: {
    ingredient: string;
    grams: number;
    role: IngredientRole;
    scaling: ScalingMode;
    gramsPerMl: number | null;
    gramsPerCup: number | null;
    scaleResolution: number;
    isEggBalance?: boolean;
  },
): Promise<RecipeLine> {
  if (recipe.ownerSub !== user.sub && !user.isAdmin) {
    throw new PermissionError('You can only edit ingredients on your own recipes.');
  }
  const ingredient = input.ingredient.trim();
  if (ingredient.length < limits.ingredient.min || ingredient.length > limits.ingredient.max) {
    throw new RuleError(`Ingredient name must be ${limits.ingredient.min}–${limits.ingredient.max} characters.`);
  }
  if (!(input.grams > 0)) {
    throw new RuleError('Ingredient grams must be greater than zero.');
  }
  return store.repo('RecipeLine').create({
    recipeId: recipe.id,
    ownerSub: recipe.ownerSub,
    ingredient,
    grams: Number(input.grams),
    role: input.role,
    scaling: input.scaling,
    gramsPerMl: input.gramsPerMl,
    gramsPerCup: input.gramsPerCup,
    scaleResolution: input.scaleResolution,
    isEggBalance: input.isEggBalance ?? false,
  });
}

export async function deleteRecipeLine(
  store: DataStore<Schema>,
  user: Person,
  recipe: Recipe,
  lineId: string,
): Promise<void> {
  if (recipe.ownerSub !== user.sub && !user.isAdmin) {
    throw new PermissionError('You can only remove ingredients from your own recipes.');
  }
  await store.repo('RecipeLine').remove(lineId);
}

export async function createBatch(
  store: DataStore<Schema>,
  user: Person,
  input: {
    recipeId: string;
    targetPieces: number;
    factor: number;
    producedOn: string;
    notes: string | null;
  },
): Promise<Batch> {
  if (!(input.factor > 0)) {
    throw new RuleError('Scale factor must be greater than zero.');
  }
  return store.repo('Batch').create({
    recipeId: input.recipeId,
    ownerSub: user.sub,
    bakerSub: user.sub,
    targetPieces: Math.max(1, Math.round(input.targetPieces)),
    factor: Number(input.factor.toFixed(2)),
    producedOn: input.producedOn,
    notes: input.notes?.trim() ? input.notes.trim().slice(0, limits.batchNotes.max) : null,
  });
}

export async function createScaleNote(
  store: DataStore<Schema>,
  user: Person,
  input: {
    recipeId: string;
    factor: number;
    outcome: ScaleOutcome;
    note: string | null;
  },
): Promise<ScaleNote> {
  if (!(input.factor > 0)) {
    throw new RuleError('Scale factor must be greater than zero.');
  }
  return store.repo('ScaleNote').create({
    recipeId: input.recipeId,
    authorSub: user.sub,
    authorName: user.displayName,
    factor: Number(input.factor.toFixed(2)),
    outcome: input.outcome,
    note: input.note?.trim() ? input.note.trim().slice(0, limits.scaleNote.max) : null,
    createdAt: new Date().toISOString(),
  });
}
