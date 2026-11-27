import { boolean, decimal, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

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

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub', 'recipeId'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class RecipeLine {
  @uuid() id!: string;
  @uuid() recipeId!: string;
  @text({ max: 120 }) ownerSub!: string;
  @text({ min: 1, max: 60 }) ingredient!: string;
  @decimal() grams!: number;
  @set('flour', 'liquid', 'fat', 'sugar', 'egg', 'leavener', 'salt', 'flavour', 'inclusion')
  role!: IngredientRole;
  @set('linear', 'sublinear', 'fixed') scaling!: ScalingMode;
  @decimal({ optional: true }) gramsPerMl?: number;
  @decimal({ optional: true }) gramsPerCup?: number;
  @decimal() scaleResolution!: number;
  @boolean({ optional: true }) isEggBalance?: boolean;
}
