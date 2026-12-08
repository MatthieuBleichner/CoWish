import type { Request, Response } from 'express';

import { createSupabaseClient, type AuthenticatedRequest } from '../../shared/auth.js';

export class AuthController {
  public constructor(private readonly getClient = createSupabaseClient) {}

  public anonymous = async (_request: Request, response: Response): Promise<void> => {
    const { data, error } = await this.getClient().auth.signInAnonymously();
    if (error || !data.session || !data.user) {
      response.status(502).json({ error: 'Anonymous authentication is unavailable' });
      return;
    }

    response.status(201).json({
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: data.session.expires_at,
      user: { id: data.user.id, isAnonymous: data.user.is_anonymous === true }
    });
  };

  public session = (request: AuthenticatedRequest, response: Response): void => {
    response.status(200).json({ user: request.authUser });
  };
}

export const authController = new AuthController();
