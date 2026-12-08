import { Router } from 'express';

import { requireAuthentication, supabaseAuthProvider } from '../../shared/auth.js';
import { createRateLimiter } from '../../shared/rate-limit.js';
import { productController } from './product.controller.js';

export const productRouter = Router();

productRouter.get('/', productController.list);

productRouter.use(requireAuthentication(supabaseAuthProvider));
productRouter.post('/import', productController.import);
productRouter.post('/refresh', productController.refreshAll);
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
productRouter.post('/:id/refresh', productController.refresh);
