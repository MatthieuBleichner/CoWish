import { Router } from 'express';

import { requireAuthentication, supabaseAuthProvider } from '../../shared/auth.js';
import { authController } from './auth.controller.js';

export const authRouter = Router();

authRouter.post('/anonymous', authController.anonymous);
authRouter.get('/session', requireAuthentication(supabaseAuthProvider), authController.session);
