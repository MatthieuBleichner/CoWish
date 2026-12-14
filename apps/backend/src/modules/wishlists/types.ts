export interface WishlistSummary {
  id: string;
  name: string;
  itemCount: number;
  updatedAt: string;
}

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
