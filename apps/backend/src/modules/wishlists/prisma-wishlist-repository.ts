import { PrismaClient } from '@prisma/client';

import type { CreateWishlistInput, WishlistRepository, WishlistSummary } from './types.js';

export class PrismaWishlistRepository implements WishlistRepository {
  public constructor(private readonly client: PrismaClient) {}

  public async listByUser(userId: string): Promise<WishlistSummary[]> {
    const wishlists = await this.client.wishlist.findMany({
      where: { participants: { some: { userId } } },
      ...this.listOptions()
    });
    return wishlists.map(wishlist => this.toSummary(wishlist));
  }

  public async create(input: CreateWishlistInput): Promise<WishlistSummary> {
    const wishlist = await this.client.wishlist.create({
      data: {
        id: input.id,
        shareToken: input.shareToken,
        name: input.name,
        ...(input.ownerId ? { ownerId: input.ownerId } : {}),
        ...(input.ownerId
          ? { participants: { create: { userId: input.ownerId, role: 'OWNER' } } }
          : {})
      },
      include: { _count: { select: { items: true } } }
    });
    return this.toSummary(wishlist);
  }

  private listOptions() {
    return {
      include: { _count: { select: { items: true } } },
      orderBy: { updatedAt: 'desc' as const }
    };
  }

  private toSummary(wishlist: {
    id: string;
    name: string;
    updatedAt: Date;
    _count: { items: number };
  }): WishlistSummary {
    return {
      id: wishlist.id,
      name: wishlist.name,
      itemCount: wishlist._count.items,
      updatedAt: wishlist.updatedAt.toISOString()
    };
  }
}
