import assert from 'node:assert/strict';
import { test } from 'node:test';

import { WishlistService } from '../src/modules/wishlists/wishlist.service.js';
import type { WishlistRepository, WishlistSummary } from '../src/modules/wishlists/types.js';

class MemoryWishlistRepository implements WishlistRepository {
  public created: WishlistSummary[] = [];

  public async listByUser(): Promise<WishlistSummary[]> {
    return this.created;
  }

  public async create(input: {
    id: string;
    shareToken: string;
    name: string;
    ownerId?: string;
  }): Promise<WishlistSummary> {
    const summary = {
      id: input.id,
      name: input.name,
      itemCount: 0,
      updatedAt: '2026-12-11T12:00:00.000Z'
    };
    this.created.push(summary);
    return summary;
  }
}

test('creates a wishlist with an opaque share token', async () => {
  const repository = new MemoryWishlistRepository();
  const service = new WishlistService(
    repository,
    () => 'wishlist-1',
    () => 'token-1'
  );

  const wishlist = await service.create('Weekend getaway', 'user-1');

  assert.deepEqual(wishlist, {
    id: 'wishlist-1',
    name: 'Weekend getaway',
    itemCount: 0,
    updatedAt: '2026-12-11T12:00:00.000Z'
  });
});
