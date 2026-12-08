import type { Request, Response } from 'express';

import { createSupabaseClient, type AuthenticatedRequest } from '../../shared/auth.js';

export class AuthController {
  public constructor(private readonly getClient = createSupabaseClient) {}

  public anonymous = async (request: Request, response: Response): Promise<void> => {
    const firstName = request.body?.firstName;
    if (typeof firstName !== 'string' || firstName.trim() === '' || firstName.trim().length > 80) {
      response.status(400).json({ error: 'A first name of 80 characters or fewer is required' });
      return;
    }

    const { data, error } = await this.getClient().auth.signInAnonymously({
      options: { data: { first_name: firstName.trim() } }
    });
    if (error || !data.session || !data.user) {
      response.status(502).json({ error: 'Anonymous authentication is unavailable' });
      return;
    }

    response.status(201).json({
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: data.session.expires_at ?? null,
      user: { id: data.user.id, isAnonymous: data.user.is_anonymous === true }
    });
  };

  public refresh = async (request: Request, response: Response): Promise<void> => {
    const refreshToken = request.body?.refreshToken;
    if (typeof refreshToken !== 'string' || refreshToken.trim() === '') {
      response.status(400).json({ error: 'A refresh token is required' });
      return;
    }

    const { data, error } = await this.getClient().auth.refreshSession({
      refresh_token: refreshToken
    });
    if (error || !data.session || !data.user) {
      response.status(401).json({ error: 'The session could not be refreshed' });
      return;
    }

    response.status(200).json({
      accessToken: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: data.session.expires_at ?? null,
      user: { id: data.user.id, isAnonymous: data.user.is_anonymous === true }
    });
  };

  public session = (request: AuthenticatedRequest, response: Response): void => {
    response.status(200).json({ user: request.authUser });
  };
}

export const authController = new AuthController();
