import { randomUUID, randomBytes } from 'node:crypto';

import { prisma } from '../../shared/prisma.js';
import { PrismaWishlistRepository } from './prisma-wishlist-repository.js';
import type { WishlistRepository, WishlistSummary } from './types.js';

const emptyWishlistRepository: WishlistRepository = {
  listByUser: async () => [],
  create: async input => ({
    id: input.id,
    name: input.name,
    itemCount: 0,
    updatedAt: new Date().toISOString()
  })
};

export class WishlistService {
  public constructor(
    private readonly repository: WishlistRepository,
    private readonly createId: () => string = randomUUID,
    private readonly createToken: () => string = () => randomBytes(16).toString('base64url')
  ) {}

  public listByUser(userId: string): Promise<WishlistSummary[]> {
    return this.repository.listByUser(userId);
  }

  public create(name: string, ownerId?: string): Promise<WishlistSummary> {
    const shareToken = this.createToken();
    return this.repository.create({
      id: this.createId(),
      shareToken,
      name,
      ...(ownerId ? { ownerId } : {})
    });
  }
}

export const wishlistService = new WishlistService(
  process.env.NODE_ENV === 'test' ? emptyWishlistRepository : new PrismaWishlistRepository(prisma)
);
