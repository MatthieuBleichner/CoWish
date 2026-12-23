import { getJson, postJson } from '../../../api/client';
import { queryOptions } from '@tanstack/react-query';
import type {
  PriceObservation,
  Product,
  ProductComment,
  ProductVote,
  ProductVoteValue
} from '@cowish/shared';

const isString = (value: unknown): value is string => typeof value === 'string';

const isPriceObservation = (value: unknown): value is PriceObservation => {
  if (!value || typeof value !== 'object') return false;
  const observation = value as Record<string, unknown>;
  return (
    typeof observation.price === 'number' &&
    isString(observation.currency) &&
    isString(observation.checkedAt)
  );
};

const isProductVote = (value: unknown): value is ProductVote => {
  if (!value || typeof value !== 'object') return false;
  const vote = value as Record<string, unknown>;
  return (
    isString(vote.id) &&
    isString(vote.author) &&
    (vote.value === 'up' || vote.value === 'down') &&
    isString(vote.createdAt)
  );
};

const isProductComment = (value: unknown): value is ProductComment => {
  if (!value || typeof value !== 'object') return false;
  const comment = value as Record<string, unknown>;
  return (
    isString(comment.id) &&
    isString(comment.authorId) &&
    isString(comment.authorName) &&
    isString(comment.message) &&
    isString(comment.createdAt)
  );
};

const isProduct = (value: unknown): value is Product => {
  if (!value || typeof value !== 'object') return false;
  const product = value as Record<string, unknown>;
  return (
    isString(product.id) &&
    isString(product.name) &&
    isString(product.imageUrl) &&
    (typeof product.price === 'number' || product.price === null) &&
    (isString(product.currency) || product.currency === null) &&
    ((product.price === null && product.currency === null) ||
      (typeof product.price === 'number' && isString(product.currency))) &&
    (product.availability === 'in_stock' ||
      product.availability === 'out_of_stock' ||
      product.availability === 'unknown') &&
    isString(product.sourceUrl) &&
    isString(product.createdAt) &&
    isString(product.lastCheckedAt) &&
    Array.isArray(product.priceHistory) &&
    product.priceHistory.every(isPriceObservation) &&
    Array.isArray(product.votes) &&
    product.votes.every(isProductVote) &&
    Array.isArray(product.comments) &&
    product.comments.every(isProductComment)
  );
};

const productsPath = (wishlistId: string, suffix = '') =>
  `/api/wishlists/${encodeURIComponent(wishlistId)}/products${suffix}`;

export async function fetchProducts(wishlistId: string, signal?: AbortSignal): Promise<Product[]> {
  const body = await getJson(productsPath(wishlistId), signal);
  if (!body || typeof body !== 'object') throw new Error('Invalid products response');
  const products = (body as Record<string, unknown>).products;
  if (!Array.isArray(products) || !products.every(isProduct)) {
    throw new Error('Invalid products response');
  }
  return products;
}

async function postProduct(path: string, body: unknown): Promise<Product> {
  const response = await postJson(path, body);
  if (!isProduct(response)) throw new Error('Invalid product response');
  return response;
}

export function voteOnProduct(
  wishlistId: string,
  productId: string,
  value: ProductVoteValue
): Promise<Product> {
  return postProduct(productsPath(wishlistId, `/${encodeURIComponent(productId)}/votes`), {
    value
  });
}

export function commentOnProduct(
  wishlistId: string,
  productId: string,
  message: string
): Promise<Product> {
  return postProduct(productsPath(wishlistId, `/${encodeURIComponent(productId)}/comments`), {
    message
  });
}

export async function importProduct(wishlistId: string, url: string): Promise<Product> {
  const body = await postJson(productsPath(wishlistId, '/import'), { url });
  if (!body || typeof body !== 'object') throw new Error('Invalid product import response');
  const product = (body as Record<string, unknown>).product;
  if (!isProduct(product)) throw new Error('Invalid product import response');
  return product;
}

export async function refreshProducts(wishlistId: string): Promise<void> {
  const body = await postJson(productsPath(wishlistId, '/refresh'), {});
  if (!body || typeof body !== 'object') throw new Error('Invalid product refresh response');
  const results = (body as Record<string, unknown>).results;
  if (
    !Array.isArray(results) ||
    !results.every(
      result =>
        result !== null &&
        typeof result === 'object' &&
        'status' in result &&
        (result.status === 'fulfilled' || result.status === 'rejected')
    )
  ) {
    throw new Error('Invalid product refresh response');
  }
  if (results.some(result => result.status === 'rejected')) {
    throw new Error('Some products could not be refreshed');
  }
}

export const productsQueryOptions = (wishlistId: string) =>
  queryOptions({
    queryKey: ['products', wishlistId],
    queryFn: ({ signal }) => fetchProducts(wishlistId, signal)
  });
