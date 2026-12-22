import type { NextFunction, Request, Response } from 'express';

import type { AuthenticatedRequest } from '../../shared/auth.js';
import { logPerformance, now } from '../../shared/performance.js';
import { ProductImportError, ProductNotFoundError, UnsupportedProductUrlError } from './errors.js';
import { productServiceFactory, type ProductServiceFactory } from './product.service.js';
import type { Product, ProductRefreshResult, ProductVoteValue } from './types.js';

interface ErrorResponse {
  error: string;
}

interface ListProductsResponse {
  products: Product[];
}

interface ImportProductRequestBody {
  url: string;
}

type ImportProductResponse = ProductRefreshResult | ErrorResponse;

interface RefreshProductRequestParams {
  wishlistId: string;
  id: string;
}

interface VoteRequestBody {
  value: ProductVoteValue;
}

interface CommentRequestBody {
  message: string;
}

type RefreshProductResponse = ProductRefreshResult | ErrorResponse;

type RefreshProductOutcome =
  | { status: 'fulfilled'; value: ProductRefreshResult }
  | { status: 'rejected'; productId: string; error: string };

interface RefreshAllProductsResponse {
  results: RefreshProductOutcome[];
}

const errorMessage = (reason: unknown): string =>
  reason instanceof Error ? reason.message : 'Product refresh failed';

export class ProductController {
  public constructor(private readonly serviceFactory: ProductServiceFactory) {}

  private serviceFor(request: Request<{ wishlistId?: string }>): ReturnType<ProductServiceFactory> {
    const wishlistId = request.params.wishlistId;
    if (!wishlistId) throw new Error('A wishlist identifier is required');
    return this.serviceFactory(wishlistId);
  }

  public list = async (
    request: Request<{ wishlistId?: string }>,
    response: Response<ListProductsResponse>,
    next: NextFunction
  ): Promise<void> => {
    try {
      response.status(200).json({ products: await this.serviceFor(request).list() });
    } catch (error) {
      next(error);
    }
  };

  public import = async (
    request: Request<{ wishlistId?: string }, ImportProductResponse, ImportProductRequestBody>,
    response: Response<ImportProductResponse>,
    next: NextFunction
  ): Promise<void> => {
    if (typeof request.body?.url !== 'string' || request.body.url.trim() === '') {
      response.status(400).json({ error: 'A product URL is required' });
      return;
    }

    try {
      const result = await this.serviceFor(request).import(request.body.url);
      response.status(result.previousPrice === null ? 201 : 200).json(result);
    } catch (error) {
      if (error instanceof UnsupportedProductUrlError) {
        response.status(400).json({ error: error.message });
        return;
      }
      if (error instanceof ProductImportError) {
        response.status(422).json({ error: error.message });
        return;
      }
      next(error);
    }
  };

  public refresh = async (
    request: Request<RefreshProductRequestParams, RefreshProductResponse>,
    response: Response<RefreshProductResponse>,
    next: NextFunction
  ): Promise<void> => {
    const productId = request.params.id;
    if (typeof productId !== 'string' || productId === '') {
      response.status(400).json({ error: 'A product identifier is required' });
      return;
    }

    try {
      response.status(200).json(await this.serviceFor(request).refresh(productId));
    } catch (error) {
      if (error instanceof ProductNotFoundError) {
        response.status(404).json({ error: error.message });
        return;
      }
      if (error instanceof ProductImportError) {
        response.status(422).json({ error: error.message });
        return;
      }
      next(error);
    }
  };

  public refreshAll = async (
    request: Request<{ wishlistId?: string }>,
    response: Response<RefreshAllProductsResponse | ErrorResponse>,
    next: NextFunction
  ): Promise<void> => {
    try {
      const results = (await this.serviceFor(request).refreshAll()).map(result =>
        result.status === 'fulfilled'
          ? result
          : {
              status: result.status,
              productId: result.productId,
              error: errorMessage(result.reason)
            }
      );
      response.status(200).json({ results });
    } catch (error) {
      next(error);
    }
  };

  public vote = async (
    request: AuthenticatedRequest &
      Request<RefreshProductRequestParams, Product | ErrorResponse, VoteRequestBody>,
    response: Response<Product | ErrorResponse>,
    next: NextFunction
  ): Promise<void> => {
    const author = request.authUser?.id;
    const value = request.body?.value;
    if (!author || (value !== 'up' && value !== 'down')) {
      response.status(400).json({ error: 'A valid vote is required' });
      return;
    }
    try {
      response
        .status(200)
        .json(await this.serviceFor(request).vote(request.params.id, author, value));
    } catch (error) {
      if (error instanceof ProductNotFoundError) {
        response.status(404).json({ error: error.message });
        return;
      }
      next(error);
    }
  };

  public comment = async (
    request: AuthenticatedRequest &
      Request<RefreshProductRequestParams, Product | ErrorResponse, CommentRequestBody>,
    response: Response<Product | ErrorResponse>,
    next: NextFunction
  ): Promise<void> => {
    const authorId = request.authUser?.id;
    const message = request.body?.message?.trim();
    if (!authorId || !message) {
      response.status(400).json({ error: 'A comment is required' });
      return;
    }
    if (message.length > 1000) {
      response.status(400).json({ error: 'Comments must be 1000 characters or fewer' });
      return;
    }
    try {
      const requestStartedAt = now();
      const product = await this.serviceFor(request).comment(request.params.id, authorId, message);
      const serializationStartedAt = now();
      response.status(201).json(product);
      logPerformance('comment.response.serialization', serializationStartedAt);
      logPerformance('comment.handler.total', requestStartedAt, {
        method: request.method,
        path: request.path
      });
    } catch (error) {
      if (error instanceof ProductNotFoundError) {
        response.status(404).json({ error: error.message });
        return;
      }
      next(error);
    }
  };
}

export const productController = new ProductController(productServiceFactory);
