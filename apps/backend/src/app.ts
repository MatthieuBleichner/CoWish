import cors from 'cors';
import express from 'express';

import { authRouter } from './modules/auth/auth.routes.js';
import { productRouter } from './modules/products/product.routes.js';
import { wishlistRouter } from './modules/wishlists/wishlist.routes.js';

const getAllowedOrigins = (): string[] =>
  (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean);

export const createApp = () => {
  const app = express();
  app.disable('x-powered-by');
  const allowedOrigins = getAllowedOrigins();
  const origin = allowedOrigins.includes('*') || allowedOrigins.length === 0 ? '*' : allowedOrigins;

  app.use(
    cors({
      origin,
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization']
    })
  );
  app.use(express.json());

  app.get('/api/health', (_request, response) => {
    response.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/wishlists/:wishlistId/products', productRouter);
  app.use('/api/wishlists', wishlistRouter);
  app.use((_request, response) => {
    response.status(404).json({ error: 'Route not found' });
  });
  app.use(
    (
      error: unknown,
      _request: express.Request,
      response: express.Response,
      next: express.NextFunction
    ) => {
      void next;
      console.error(error);
      response.status(500).json({ error: 'Internal server error' });
    }
  );
  return app;
};

export const app = createApp();

export default app;
