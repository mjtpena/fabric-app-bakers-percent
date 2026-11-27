import { date, decimal, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

export type ScaleOutcome = 'good' | 'spread' | 'dry' | 'salty' | 'flat' | 'dense';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.authorSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.authorSub),
  exclude: ['authorSub', 'createdAt'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.authorSub) })
export class ScaleNote {
  @uuid() id!: string;
  @uuid() recipeId!: string;
  @text({ max: 120 }) authorSub!: string;
  @text({ max: 100 }) authorName!: string;
  @decimal() factor!: number;
  @set('good', 'spread', 'dry', 'salty', 'flat', 'dense') outcome!: ScaleOutcome;
  @text({ max: 300, optional: true }) note?: string;
  @date() createdAt!: Date;
}
