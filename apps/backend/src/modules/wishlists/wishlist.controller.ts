import type { NextFunction, Request, Response } from 'express';

import type { AuthenticatedRequest } from '../../shared/auth.js';
import { wishlistService, type WishlistService } from './wishlist.service.js';
import type { WishlistSummary } from './types.js';

interface ListWishlistsResponse {
  wishlists: WishlistSummary[];
}

export class WishlistController {
  public constructor(private readonly service: WishlistService) {}

  public list = async (
    request: AuthenticatedRequest,
    response: Response<ListWishlistsResponse>,
    next: NextFunction
  ): Promise<void> => {
    const userId = request.authUser?.id;
    if (!userId) {
      response.status(401).json({ wishlists: [] });
      return;
    }
    try {
      response.status(200).json({ wishlists: await this.service.listByUser(userId) });
    } catch (error) {
      next(error);
    }
  };

  public create = async (
    request: Request<unknown, WishlistSummary | { error: string }, { name?: unknown }>,
    response: Response<WishlistSummary | { error: string }>,
    next: NextFunction
  ): Promise<void> => {
    if (typeof request.body.name !== 'string' || request.body.name.trim() === '') {
      response.status(400).json({ error: 'Wishlist name is required' });
      return;
    }
    try {
      const ownerId = (request as AuthenticatedRequest).authUser?.id;
      response.status(201).json(await this.service.create(request.body.name.trim(), ownerId));
    } catch (error) {
      next(error);
    }
  };
}

export const wishlistController = new WishlistController(wishlistService);
