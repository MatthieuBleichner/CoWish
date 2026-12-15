import { Router } from 'express';

import { wishlistController } from './wishlist.controller.js';
import { requireAuthentication, supabaseAuthProvider } from '../../shared/auth.js';

export const wishlistRouter = Router();

wishlistRouter.post('/', requireAuthentication(supabaseAuthProvider), wishlistController.create);
wishlistRouter.get('/', requireAuthentication(supabaseAuthProvider), wishlistController.list);
