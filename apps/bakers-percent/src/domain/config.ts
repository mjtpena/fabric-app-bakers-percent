/**
 * Domain constants and thresholds for Baker's Percent (Day 4.1).
 */

/** Sublinear exponent applied to salt, leaveners, and strong spices above SUBLINEAR_THRESHOLD. */
export const SUBLINEAR_EXPONENT = 0.85;

/** Scale factor above which sublinear scaling engages. */
export const SUBLINEAR_THRESHOLD = 2;

/** Scale factor above which a recipe requires a prior 'good' ScaleNote at >= TESTED_MIN_RATIO * factor. */
export const UNTESTED_FACTOR = 4;

/** Minimum fraction of the target factor a 'good' ScaleNote must cover. */
export const TESTED_MIN_RATIO = 0.5;

/** Maximum acceptable per-line rounding error (3%). */
export const MAX_ROUND_ERR = 0.03;

/** Standard whole egg mass in grams (rounded to nearest half egg = 25 g). */
export const WHOLE_EGG_GRAMS = 50;

/** Water fraction of whole eggs counted toward dough hydration. */
export const EGG_HYDRATION_FACTOR = 0.75;

/** Grams per avoirdupois ounce. */
export const GRAMS_PER_OZ = 28.3495;

export interface PanPreset {
  id: string;
  name: string;
  shape: 'round' | 'rect';
  lengthMm: number;
  widthMm: number;
  note: string;
}

export const PAN_PRESETS: PanPreset[] = [
  { id: 'round-18', name: '18 cm round tin', shape: 'round', lengthMm: 180, widthMm: 180, note: 'Small layer cake or torte' },
  { id: 'round-20', name: '20 cm round tin', shape: 'round', lengthMm: 200, widthMm: 200, note: 'Standard 8-inch round' },
  { id: 'round-23', name: '23 cm round tin', shape: 'round', lengthMm: 230, widthMm: 230, note: '9-inch springform' },
  { id: 'square-20', name: '20 × 20 cm square', shape: 'rect', lengthMm: 200, widthMm: 200, note: '8-inch brownie pan' },
  { id: 'rect-23x33', name: '23 × 33 cm slab', shape: 'rect', lengthMm: 230, widthMm: 330, note: '9 × 13 inch traybake' },
  { id: 'quarter-sheet', name: 'Quarter sheet (24 × 33 cm)', shape: 'rect', lengthMm: 240, widthMm: 330, note: 'Home oven sheet' },
  { id: 'half-sheet', name: 'Half sheet (33 × 46 cm)', shape: 'rect', lengthMm: 330, widthMm: 460, note: 'Bakery rack half sheet' },
  { id: 'full-sheet', name: 'Full sheet (46 × 66 cm)', shape: 'rect', lengthMm: 460, widthMm: 660, note: 'Commercial deck sheet' },
];
