import { ensureAuthenticatedSession } from '../../auth/auth.api';
import { getJson, postJson } from '../../../api/client';
import { queryOptions } from '@tanstack/react-query';
import type { WishlistSummary } from '@cowish/shared';

const isWishlistSummary = (value: unknown): value is WishlistSummary => {
  if (!value || typeof value !== 'object') return false;
  const wishlist = value as Record<string, unknown>;
  return (
    typeof wishlist.id === 'string' &&
    typeof wishlist.name === 'string' &&
    typeof wishlist.itemCount === 'number' &&
    typeof wishlist.updatedAt === 'string'
  );
};

export async function createWishlist(name: string): Promise<WishlistSummary> {
  await ensureAuthenticatedSession({ createAnonymous: true });
  const body = await postJson('/api/wishlists', { name });
  if (!isWishlistSummary(body)) throw new Error('Invalid wishlist response');
  return body;
}

export async function fetchWishlists(signal?: AbortSignal): Promise<WishlistSummary[]> {
  await ensureAuthenticatedSession();
  const body = await getJson('/api/wishlists', signal);
  if (!body || typeof body !== 'object') throw new Error('Invalid wishlists response');
  const wishlists = (body as Record<string, unknown>).wishlists;
  if (!Array.isArray(wishlists) || !wishlists.every(isWishlistSummary)) {
    throw new Error('Invalid wishlists response');
  }
  return wishlists;
}

export const wishlistsQueryOptions = () =>
  queryOptions({
    queryKey: ['wishlists'],
    queryFn: ({ signal }) => fetchWishlists(signal)
  });
