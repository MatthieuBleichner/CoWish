import { Router } from 'express';

import { requireAuthentication, supabaseAuthProvider } from '../../shared/auth.js';
import { createRateLimiter } from '../../shared/rate-limit.js';
import { productController } from './product.controller.js';

export const productRouter = Router({ mergeParams: true });

productRouter.get('/', productController.list);

// Refreshing public product metadata does not change list membership or user content.
productRouter.post('/refresh', productController.refreshAll);
productRouter.post('/:id/refresh', productController.refresh);

productRouter.use(requireAuthentication(supabaseAuthProvider));
// Adding an item requires a verified Supabase session, including an anonymous user.
productRouter.post('/import', productController.import);
productRouter.post(
  '/:id/votes',
  createRateLimiter({ windowMs: 60_000, max: 30 }),
  productController.vote
);
productRouter.post(
  '/:id/comments',
  createRateLimiter({ windowMs: 60_000, max: 10 }),
  productController.comment
);
