import type { WishlistSummary } from '@cowish/shared';

export type { WishlistSummary } from '@cowish/shared';

export interface CreateWishlistInput {
  id: string;
  shareToken: string;
  name: string;
  ownerId?: string;
}

export interface WishlistRepository {
  listByUser(userId: string): Promise<WishlistSummary[]>;
  create(input: CreateWishlistInput): Promise<WishlistSummary>;
}
