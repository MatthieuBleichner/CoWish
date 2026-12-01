import { Router } from 'express';

import { productController } from './product.controller.js';

export const productRouter = Router();

productRouter.get('/', productController.list);
productRouter.post('/import', productController.import);
productRouter.post('/refresh', productController.refreshAll);
productRouter.post('/:id/votes', productController.vote);
productRouter.post('/:id/comments', productController.comment);
productRouter.post('/:id/refresh', productController.refresh);
