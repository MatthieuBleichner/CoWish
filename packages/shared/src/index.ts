export type ProductAvailability = 'in_stock' | 'out_of_stock' | 'unknown';

export interface PriceObservation {
  price: number;
  currency: string;
  checkedAt: string;
}

export type ProductVoteValue = 'up' | 'down';

export interface ProductVote {
  id: string;
  author: string;
  value: ProductVoteValue;
  createdAt: string;
}

export interface NewProductComment {
  id: string;
  authorId: string;
  message: string;
  createdAt: string;
}

export interface ProductComment extends NewProductComment {
  authorName: string;
}

export interface WishlistSummary {
  id: string;
  name: string;
  itemCount: number;
  updatedAt: string;
}

export interface Product {
  id: string;
  name: string;
  imageUrl: string;
  price: number | null;
  currency: string | null;
  availability: ProductAvailability;
  sourceUrl: string;
  createdAt: string;
  lastCheckedAt: string;
  priceHistory: PriceObservation[];
  votes: ProductVote[];
  comments: ProductComment[];
}
