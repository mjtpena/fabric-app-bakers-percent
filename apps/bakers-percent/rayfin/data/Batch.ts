import { date, decimal, entity, int, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read')
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub', 'bakerSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class Batch {
  @uuid() id!: string;
  @uuid() recipeId!: string;
  @text({ max: 120 }) ownerSub!: string;
  @text({ max: 120 }) bakerSub!: string;
  @int() targetPieces!: number;
  @decimal() factor!: number;
  @date({ optional: true }) producedOn?: Date;
  @text({ max: 300, optional: true }) notes?: string;
}
