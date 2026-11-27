import { boolean, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type RecipeKind = 'cookie' | 'bar' | 'bread' | 'cake' | 'dough';
export type PanShape = 'none' | 'round' | 'rect';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class Recipe {
  @uuid() id!: string;
  @text({ min: 3, max: 80 }) name!: string;
  @text({ max: 120 }) ownerSub!: string;
  @text({ max: 100 }) ownerName!: string;
  @set('cookie', 'bar', 'bread', 'cake', 'dough') kind!: RecipeKind;
  @int() yieldCount!: number;
  @int() pieceGrams!: number;
  @set({ enum: ['none', 'round', 'rect'], optional: true }) panShape?: PanShape;
  @int({ optional: true }) panLengthMm?: number;
  @int({ optional: true }) panWidthMm?: number;
  @int() bakeMinutes!: number;
  @int() bakeTempC!: number;
  @boolean() testedAtScale!: boolean;
  @text({ max: 400, optional: true }) notes?: string;
}
