import { randomUUID } from 'node:crypto';

import { ProductNotFoundError } from './errors.js';
import { PrismaProductRepository } from './prisma-product-repository.js';
import { prisma } from '../../shared/prisma.js';
import { logPerformance, now } from '../../shared/performance.js';
import { HttpProductExtractor } from './product-extractor.js';
import type {
  Product,
  ProductExtractor,
  FailedProductImportRepository,
  ProductRefreshResult,
  ProductRepository,
  ProductVoteValue
} from './types.js';
import { normalizeProductUrl } from './url.js';

export type ProductRefreshOutcome =
  | { status: 'fulfilled'; value: ProductRefreshResult }
  | { status: 'rejected'; productId: string; reason: unknown };

const emptyProductRepository: ProductRepository = {
  list: async () => [],
  findById: async () => undefined,
  findBySourceUrl: async () => undefined,
  saveVote: async () => {
    throw new Error('Votes are not available in the empty product repository');
  },
  saveComment: async () => {
    throw new Error('Comments are not available in the empty product repository');
  },
  save: async () => undefined
};

export class ProductService {
  public constructor(
    private readonly repository: ProductRepository,
    private readonly extractor: ProductExtractor,
    private readonly now: () => Date = () => new Date(),
    private readonly createId: () => string = randomUUID,
    private readonly failedImports: FailedProductImportRepository = {
      record: async () => undefined
    }
  ) {}

  public list(): Promise<Product[]> {
    return this.repository.list();
  }

  public async import(sourceUrl: string): Promise<ProductRefreshResult> {
    const normalizedUrl = normalizeProductUrl(sourceUrl);
    try {
      const existing = await this.repository.findBySourceUrl(normalizedUrl);
      if (existing) return await this.refreshProduct(existing);

      const extracted = await this.extractor.extract(normalizedUrl);
      const checkedAt = this.now().toISOString();
      const priceHistory =
        extracted.price !== null && extracted.currency !== null
          ? [{ price: extracted.price, currency: extracted.currency, checkedAt }]
          : [];
      const product: Product = {
        id: this.createId(),
        sourceUrl: normalizedUrl,
        ...extracted,
        createdAt: checkedAt,
        lastCheckedAt: checkedAt,
        priceHistory,
        votes: [],
        comments: []
      };
      await this.repository.save(product);
      return { product, priceChanged: false, previousPrice: null };
    } catch (error) {
      await this.failedImports
        .record({ sourceUrl: normalizedUrl, failedAt: this.now().toISOString() })
        .catch(() => undefined);
      throw error;
    }
  }

  public async refresh(id: string): Promise<ProductRefreshResult> {
    const product = await this.repository.findById(id);
    if (!product) throw new ProductNotFoundError('Product not found');
    return this.refreshProduct(product);
  }

  public async refreshAll(): Promise<ProductRefreshOutcome[]> {
    const products = await this.repository.list();
    const results = await Promise.allSettled(products.map(product => this.refreshProduct(product)));

    return results.map((result, index) =>
      result.status === 'fulfilled'
        ? result
        : {
            status: result.status,
            productId: products[index]?.id ?? 'unknown',
            reason: result.reason
          }
    );
  }

  public async vote(id: string, author: string, value: ProductVoteValue): Promise<Product> {
    await this.findProduct(id);
    return this.repository.saveVote(id, author, value, this.now().toISOString());
  }

  public async comment(id: string, authorId: string, message: string): Promise<Product> {
    const lookupStartedAt = now();
    await this.findProduct(id);
    logPerformance('comment.db.initialLookup', lookupStartedAt);

    const saveStartedAt = now();
    const product = await this.repository.saveComment(id, {
      id: this.createId(),
      authorId,
      message,
      createdAt: this.now().toISOString()
    });
    logPerformance('comment.db.writeAndReload', saveStartedAt);
    return product;
  }

  private async findProduct(id: string): Promise<Product> {
    const product = await this.repository.findById(id);
    if (!product) throw new ProductNotFoundError('Product not found');
    return product;
  }

  private async refreshProduct(product: Product): Promise<ProductRefreshResult> {
    const extracted = await this.extractor.extract(product.sourceUrl);
    const previousPrice = product.price;
    const checkedAt = this.now().toISOString();
    const hasExtractedPrice = extracted.price !== null && extracted.currency !== null;
    const nextPrice = hasExtractedPrice ? extracted.price : product.price;
    const nextCurrency = hasExtractedPrice ? extracted.currency : product.currency;
    const priceHistory = [...product.priceHistory];
    if (extracted.price !== null && extracted.currency !== null) {
      priceHistory.push({ price: extracted.price, currency: extracted.currency, checkedAt });
    }
    const updated: Product = {
      ...product,
      ...extracted,
      price: nextPrice,
      currency: nextCurrency,
      lastCheckedAt: checkedAt,
      priceHistory
    };
    await this.repository.save(updated);
    return {
      product: updated,
      priceChanged:
        previousPrice !== null &&
        hasExtractedPrice &&
        (previousPrice !== extracted.price || product.currency !== extracted.currency),
      previousPrice
    };
  }
}

export type ProductServiceFactory = (wishlistId: string) => ProductService;

const createProductService = (wishlistId: string): ProductService =>
  new ProductService(
    process.env.NODE_ENV === 'test'
      ? emptyProductRepository
      : new PrismaProductRepository(prisma, wishlistId),
    new HttpProductExtractor(),
    () => new Date(),
    randomUUID,
    { record: async () => undefined }
  );

export const productServiceFactory: ProductServiceFactory = wishlistId =>
  createProductService(wishlistId);
