import { Router } from 'express';

import { requireAuthentication, supabaseAuthProvider } from '../../shared/auth.js';
import { productController } from './product.controller.js';

export const productRouter = Router();

productRouter.use(requireAuthentication(supabaseAuthProvider));

productRouter.get('/', productController.list);
productRouter.post('/import', productController.import);
productRouter.post('/refresh', productController.refreshAll);
productRouter.post('/:id/votes', productController.vote);
productRouter.post('/:id/comments', productController.comment);
productRouter.post('/:id/refresh', productController.refresh);
