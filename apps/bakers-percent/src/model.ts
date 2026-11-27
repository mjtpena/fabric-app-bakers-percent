import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export type RecipeKind = 'cookie' | 'bar' | 'bread' | 'cake' | 'dough';
export type PanShape = 'none' | 'round' | 'rect';
export type IngredientRole =
  | 'flour'
  | 'liquid'
  | 'fat'
  | 'sugar'
  | 'egg'
  | 'leavener'
  | 'salt'
  | 'flavour'
  | 'inclusion';
export type ScalingMode = 'linear' | 'sublinear' | 'fixed';
export type ScaleOutcome = 'good' | 'spread' | 'dry' | 'salty' | 'flat' | 'dense';

export const limits = {
  recipeName: { min: 3, max: 80 },
  recipeNotes: { max: 400 },
  ingredient: { min: 1, max: 60 },
  batchNotes: { max: 300 },
  scaleNote: { max: 300 },
} as const;

export interface Recipe {
  id: string;
  name: string;
  ownerSub: string;
  ownerName: string;
  kind: RecipeKind;
  yieldCount: number;
  pieceGrams: number;
  panShape: PanShape | null;
  panLengthMm: number | null;
  panWidthMm: number | null;
  bakeMinutes: number;
  bakeTempC: number;
  testedAtScale: boolean;
  notes: string | null;
}

export interface RecipeLine {
  id: string;
  recipeId: string;
  ownerSub: string;
  ingredient: string;
  grams: number;
  role: IngredientRole;
  scaling: ScalingMode;
  gramsPerMl: number | null;
  gramsPerCup: number | null;
  scaleResolution: number;
  isEggBalance: boolean | null;
}

export interface Batch {
  id: string;
  recipeId: string;
  ownerSub: string;
  bakerSub: string;
  targetPieces: number;
  factor: number;
  producedOn: string | null;
  notes: string | null;
}

export interface ScaleNote {
  id: string;
  recipeId: string;
  authorSub: string;
  authorName: string;
  factor: number;
  outcome: ScaleOutcome;
  note: string | null;
  createdAt: string;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  Recipe: Recipe;
  RecipeLine: RecipeLine;
  Batch: Batch;
  ScaleNote: ScaleNote;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  Recipe: {
    name: 'Recipe',
    fields: {
      id: 'uuid',
      name: 'text',
      ownerSub: 'text',
      ownerName: 'text',
      kind: 'text',
      yieldCount: 'int',
      pieceGrams: 'int',
      panShape: 'text',
      panLengthMm: 'int',
      panWidthMm: 'int',
      bakeMinutes: 'int',
      bakeTempC: 'int',
      testedAtScale: 'bool',
      notes: 'text',
    },
  },
  RecipeLine: {
    name: 'RecipeLine',
    fields: {
      id: 'uuid',
      recipeId: 'uuid',
      ownerSub: 'text',
      ingredient: 'text',
      grams: 'decimal',
      role: 'text',
      scaling: 'text',
      gramsPerMl: 'decimal',
      gramsPerCup: 'decimal',
      scaleResolution: 'decimal',
      isEggBalance: 'bool',
    },
  },
  Batch: {
    name: 'Batch',
    fields: {
      id: 'uuid',
      recipeId: 'uuid',
      ownerSub: 'text',
      bakerSub: 'text',
      targetPieces: 'int',
      factor: 'decimal',
      producedOn: 'date',
      notes: 'text',
    },
  },
  ScaleNote: {
    name: 'ScaleNote',
    fields: {
      id: 'uuid',
      recipeId: 'uuid',
      authorSub: 'text',
      authorName: 'text',
      factor: 'decimal',
      outcome: 'text',
      note: 'text',
      createdAt: 'date',
    },
  },
};
