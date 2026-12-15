import { Router } from 'express';

import { requireAuthentication, supabaseAuthProvider } from '../../shared/auth.js';
import { createRateLimiter } from '../../shared/rate-limit.js';
import { authController } from './auth.controller.js';

export const authRouter = Router();

authRouter.post(
  '/anonymous',
  createRateLimiter({ windowMs: 60_000, max: 5 }),
  authController.anonymous
);
authRouter.post('/refresh', authController.refresh);
authRouter.post('/anonymous/name', authController.updateAnonymousFirstName);
authRouter.get('/session', requireAuthentication(supabaseAuthProvider), authController.session);
