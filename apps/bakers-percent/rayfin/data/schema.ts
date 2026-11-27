import { AppMarker } from './AppMarker.js';
import { Batch } from './Batch.js';
import { Person } from './Person.js';
import { Recipe } from './Recipe.js';
import { RecipeLine } from './RecipeLine.js';
import { ScaleNote } from './ScaleNote.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  Recipe: Recipe;
  RecipeLine: RecipeLine;
  Batch: Batch;
  ScaleNote: ScaleNote;
};

export const schema = [Person, AppMarker, Recipe, RecipeLine, Batch, ScaleNote];
