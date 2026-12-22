import assert from 'node:assert/strict';
import { test } from 'node:test';

import { UnsupportedProductUrlError } from '../src/modules/products/errors.js';
import { ProductService } from '../src/modules/products/product.service.js';
import type {
  ExtractedProduct,
  NewProductComment,
  Product,
  ProductExtractor,
  ProductRepository
} from '../src/modules/products/types.js';
import { identifyAmazonProductUrl, normalizeProductUrl } from '../src/modules/products/url.js';

class SequenceExtractor implements ProductExtractor {
  public constructor(private readonly results: ExtractedProduct[]) {}

  public async extract(): Promise<ExtractedProduct> {
    const result = this.results.shift();
    if (!result) throw new Error('No extraction result configured');
    return result;
  }
}

class MemoryProductRepository implements ProductRepository {
  private products: Product[] = [];

  public async list(): Promise<Product[]> {
    return structuredClone(this.products);
  }

  public async findById(id: string): Promise<Product | undefined> {
    return this.products.find(product => product.id === id);
  }

  public async findBySourceUrl(sourceUrl: string): Promise<Product | undefined> {
    return this.products.find(product => product.sourceUrl === sourceUrl);
  }

  public async saveVote(
    id: string,
    author: string,
    value: Product['votes'][number]['value'],
    now: string
  ): Promise<Product> {
    const product = await this.findById(id);
    if (!product) throw new Error('Product not found');
    const existing = product.votes.find(vote => vote.author === author);
    product.votes = product.votes.filter(vote => vote.author !== author);
    if (existing?.value !== value) {
      product.votes.push({
        id: existing?.id ?? `vote-${author}`,
        author,
        value,
        createdAt: now
      });
    }
    await this.save(product);
    return structuredClone(product);
  }

  public async saveComment(id: string, comment: NewProductComment): Promise<Product> {
    const product = await this.findById(id);
    if (!product) throw new Error('Product not found');
    product.comments.push({ ...structuredClone(comment), authorName: 'Unknown' });
    await this.save(product);
    return structuredClone(product);
  }

  public async save(product: Product): Promise<void> {
    const index = this.products.findIndex(candidate => candidate.id === product.id);
    if (index === -1) this.products.push(structuredClone(product));
    else this.products[index] = structuredClone(product);
  }
}

test('imports, persists, lists, and refreshes a product with price-change detection', async () => {
  const dates = [new Date('2026-11-24T10:00:00Z'), new Date('2026-11-25T10:00:00Z')];
  const service = new ProductService(
    new MemoryProductRepository(),
    new SequenceExtractor([
      {
        name: 'Tilda',
        imageUrl: 'https://img/one.jpg',
        price: 284.25,
        currency: 'EUR',
        availability: 'in_stock'
      },
      {
        name: 'Tilda',
        imageUrl: 'https://img/two.jpg',
        price: 269,
        currency: 'EUR',
        availability: 'out_of_stock'
      }
    ]),
    () => dates.shift() ?? new Date('2026-11-26T10:00:00Z'),
    () => 'product-1'
  );

  const first = await service.import(
    'https://shop.example.com/products/tapis-tilda?variant=42&_su_rec=tracking'
  );
  assert.equal(first.product.sourceUrl, 'https://shop.example.com/products/tapis-tilda?variant=42');
  assert.equal(first.priceChanged, false);
  assert.equal(first.product.priceHistory.length, 1);
  assert.deepEqual(first.product.votes, []);
  assert.deepEqual(first.product.comments, []);

  const second = await service.refresh('product-1');
  assert.equal(second.priceChanged, true);
  assert.equal(second.previousPrice, 284.25);
  assert.equal(second.product.price, 269);
  assert.equal(second.product.imageUrl, 'https://img/two.jpg');
  assert.equal(second.product.availability, 'out_of_stock');
  assert.equal(second.product.priceHistory.length, 2);
  assert.equal((await service.list()).length, 1);

  assert.equal((await service.list())[0]?.availability, 'out_of_stock');
});

test('rejects missing and non-HTTPS product URLs', () => {
  assert.throws(() => normalizeProductUrl(''), UnsupportedProductUrlError);
  assert.throws(
    () => normalizeProductUrl('http://example.com/product'),
    new UnsupportedProductUrlError('Only HTTPS product URLs are supported')
  );
});

test('stores one vote per author and append-only attributed comments', async () => {
  const dates = [
    new Date('2026-11-28T10:00:00Z'),
    new Date('2026-11-28T10:01:00Z'),
    new Date('2026-11-28T10:02:00Z'),
    new Date('2026-11-28T10:03:00Z')
  ];
  let nextId = 0;
  const service = new ProductService(
    new MemoryProductRepository(),
    new SequenceExtractor([
      {
        name: 'Shared choice',
        imageUrl: 'https://img/choice.jpg',
        price: 42,
        currency: 'EUR',
        availability: 'in_stock'
      }
    ]),
    () => dates.shift() ?? new Date('2026-11-28T11:00:00Z'),
    () => `id-${++nextId}`
  );
  const imported = await service.import('https://shop.example.com/choice');

  await service.vote(imported.product.id, 'Alex', 'up');
  const changedVote = await service.vote(imported.product.id, 'Alex', 'down');
  assert.equal(changedVote.votes.length, 1);
  assert.equal(changedVote.votes[0]?.value, 'down');

  const commented = await service.comment(imported.product.id, 'Sam', 'I prefer this colour.');
  assert.deepEqual(
    commented.comments.map(comment => [comment.authorId, comment.authorName, comment.message]),
    [['Sam', 'Unknown', 'I prefer this colour.']]
  );

  const removedVote = await service.vote(imported.product.id, 'Alex', 'down');
  assert.deepEqual(removedVote.votes, []);
  assert.equal(removedVote.comments.length, 1);
});

test('recognizes Amazon product URLs by trusted host and ASIN', () => {
  assert.deepEqual(
    identifyAmazonProductUrl('https://www.amazon.fr/BRIO-World/dp/B003AVMUU4/ref=something'),
    { asin: 'B003AVMUU4', host: 'www.amazon.fr' }
  );
  assert.deepEqual(identifyAmazonProductUrl('https://amazon.co.uk/gp/product/b003avmuu4'), {
    asin: 'B003AVMUU4',
    host: 'amazon.co.uk'
  });
  assert.equal(
    identifyAmazonProductUrl('https://www.amazon.fr.attacker.example/dp/B003AVMUU4'),
    undefined
  );
  assert.equal(identifyAmazonProductUrl('https://www.amazon.fr/not-a-product'), undefined);
});

test('records a normalized URL when a product import fails', async () => {
  const expectedError = new Error('Source blocked the import');
  const failures: { sourceUrl: string; failedAt: string }[] = [];
  const service = new ProductService(
    new MemoryProductRepository(),
    { extract: async () => Promise.reject(expectedError) },
    () => new Date('2026-11-27T15:00:00Z'),
    () => 'unused-product-id',
    { record: async failure => failures.push(failure) }
  );

  await assert.rejects(
    service.import('https://shop.example/product?tracking=removed&variant=blue'),
    expectedError
  );

  assert.deepEqual(failures, [
    {
      sourceUrl: 'https://shop.example/product?variant=blue',
      failedAt: '2026-11-27T15:00:00.000Z'
    }
  ]);
});

test('imports a product without a price and preserves a known price on a partial refresh', async () => {
  const extractor = new SequenceExtractor([
    {
      name: 'Amazon preview',
      imageUrl: 'https://images.example/preview.jpg',
      price: null,
      currency: null,
      availability: 'unknown'
    },
    {
      name: 'Amazon product',
      imageUrl: 'https://images.example/product.jpg',
      price: 75.99,
      currency: 'EUR',
      availability: 'in_stock'
    },
    {
      name: 'Amazon product refreshed',
      imageUrl: 'https://images.example/refreshed.jpg',
      price: null,
      currency: null,
      availability: 'unknown'
    }
  ]);
  const service = new ProductService(
    new MemoryProductRepository(),
    extractor,
    () => new Date('2026-11-27T12:00:00Z'),
    () => 'partial-product'
  );

  const imported = await service.import('https://www.amazon.fr/dp/B003AVMUU4');
  assert.equal(imported.product.price, null);
  assert.equal(imported.product.currency, null);
  assert.deepEqual(imported.product.priceHistory, []);

  const priced = await service.refresh(imported.product.id);
  assert.equal(priced.product.price, 75.99);
  assert.equal(priced.priceChanged, false);
  assert.equal(priced.product.priceHistory.length, 1);

  const partialRefresh = await service.refresh(imported.product.id);
  assert.equal(partialRefresh.product.name, 'Amazon product refreshed');
  assert.equal(partialRefresh.product.price, 75.99);
  assert.equal(partialRefresh.product.currency, 'EUR');
  assert.equal(partialRefresh.product.priceHistory.length, 1);
  assert.equal(partialRefresh.priceChanged, false);
});

test('refreshes all imported products', async () => {
  const service = new ProductService(
    new MemoryProductRepository(),
    new SequenceExtractor([
      {
        name: 'First product',
        imageUrl: 'https://img/first.jpg',
        price: 10,
        currency: 'EUR',
        availability: 'in_stock'
      },
      {
        name: 'Second product',
        imageUrl: 'https://img/second.jpg',
        price: 20,
        currency: 'EUR',
        availability: 'in_stock'
      },
      {
        name: 'First product',
        imageUrl: 'https://img/first.jpg',
        price: 9,
        currency: 'EUR',
        availability: 'in_stock'
      },
      {
        name: 'Second product',
        imageUrl: 'https://img/second.jpg',
        price: 20,
        currency: 'EUR',
        availability: 'out_of_stock'
      }
    ]),
    () => new Date('2026-11-27T10:00:00Z'),
    (() => {
      const ids = ['product-1', 'product-2'];
      return () => ids.shift() ?? 'unexpected-product';
    })()
  );

  await service.import('https://shop.example.com/products/first');
  await service.import('https://shop.example.com/products/second');

  const results = await service.refreshAll();

  assert.equal(results.length, 2);
  assert.equal(results[0]?.status, 'fulfilled');
  assert.equal(results[1]?.status, 'fulfilled');
  if (results[0]?.status !== 'fulfilled' || results[1]?.status !== 'fulfilled') {
    assert.fail('Expected both product refreshes to succeed');
  }
  assert.equal(results[0].value.product.id, 'product-1');
  assert.equal(results[0].value.priceChanged, true);
  assert.equal(results[1].value.product.id, 'product-2');
  assert.equal(results[1].value.priceChanged, false);
  assert.equal(results[1].value.product.availability, 'out_of_stock');
  assert.deepEqual(
    (await service.list()).map(product => product.priceHistory.length),
    [2, 2]
  );
});

test('continues refreshing products after one refresh fails', async () => {
  const products = [
    {
      id: 'product-1',
      sourceUrl: 'https://shop.example.com/first',
      name: 'First',
      imageUrl: 'https://img/first.jpg',
      price: 10,
      currency: 'EUR',
      availability: 'in_stock' as const,
      createdAt: '2026-11-27T10:00:00.000Z',
      lastCheckedAt: '2026-11-27T10:00:00.000Z',
      priceHistory: []
    },
    {
      id: 'product-2',
      sourceUrl: 'https://shop.example.com/second',
      name: 'Second',
      imageUrl: 'https://img/second.jpg',
      price: 20,
      currency: 'EUR',
      availability: 'in_stock' as const,
      createdAt: '2026-11-27T10:00:00.000Z',
      lastCheckedAt: '2026-11-27T10:00:00.000Z',
      priceHistory: []
    }
  ];
  const repository = {
    list: async () => products,
    findById: async () => undefined,
    findBySourceUrl: async () => undefined,
    save: async () => undefined
  };
  let extraction = 0;
  const extractor: ProductExtractor = {
    extract: async () => {
      extraction += 1;
      if (extraction === 1) throw new Error('Source unavailable');
      return {
        name: 'Second',
        imageUrl: 'https://img/second.jpg',
        price: 19,
        currency: 'EUR',
        availability: 'in_stock'
      };
    }
  };
  const service = new ProductService(repository, extractor);

  const results = await service.refreshAll();

  assert.equal(results[0]?.status, 'rejected');
  if (results[0]?.status !== 'rejected') assert.fail('Expected the first refresh to fail');
  assert.equal(results[0].productId, 'product-1');
  assert.equal(results[1]?.status, 'fulfilled');
});
