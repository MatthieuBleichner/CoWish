import type {
  Product,
  ProductAvailability,
  NewProductComment,
  ProductVoteValue
} from '@cowish/shared';

export type {
  PriceObservation,
  Product,
  ProductAvailability,
  ProductComment,
  NewProductComment,
  ProductVote,
  ProductVoteValue
} from '@cowish/shared';

export interface ExtractedProduct {
  name: string;
  imageUrl: string;
  price: number | null;
  currency: string | null;
  availability: ProductAvailability;
}

export interface ProductRefreshResult {
  product: Product;
  priceChanged: boolean;
  previousPrice: number | null;
}

export interface ProductExtractor {
  extract(sourceUrl: string): Promise<ExtractedProduct>;
}

export interface FailedProductImport {
  sourceUrl: string;
  failedAt: string;
}

export interface FailedProductImportRepository {
  record(failure: FailedProductImport): Promise<void>;
}

export interface ProductRepository {
  list(): Promise<Product[]>;
  findById(id: string): Promise<Product | undefined>;
  findBySourceUrl(sourceUrl: string): Promise<Product | undefined>;
  saveVote(id: string, author: string, value: ProductVoteValue, now: string): Promise<Product>;
  saveComment(id: string, comment: NewProductComment): Promise<Product>;
  save(product: Product): Promise<void>;
}
