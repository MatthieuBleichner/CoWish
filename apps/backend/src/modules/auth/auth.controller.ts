import type { Request, Response } from 'express';

import { createSupabaseClient, type AuthenticatedRequest } from '../../shared/auth.js';

const getFirstName = (user: { user_metadata?: Record<string, unknown> }): string | null => {
  const firstName = user.user_metadata?.first_name;
  return typeof firstName === 'string' && firstName.trim() !== '' ? firstName.trim() : null;
};

const sessionResponse = (
  session: {
    access_token: string;
    refresh_token: string;
    expires_at?: number;
  },
  user: { id: string; is_anonymous?: boolean; user_metadata?: Record<string, unknown> }
) => ({
  accessToken: session.access_token,
  refreshToken: session.refresh_token,
  expiresAt: session.expires_at ?? null,
  user: {
    id: user.id,
    isAnonymous: user.is_anonymous === true,
    firstName: getFirstName(user)
  }
});

export class AuthController {
  public constructor(private readonly getClient = createSupabaseClient) {}

  public anonymous = async (request: Request, response: Response): Promise<void> => {
    const firstName = request.body?.firstName;
    if (
      firstName !== undefined &&
      (typeof firstName !== 'string' || firstName.trim().length > 80)
    ) {
      response.status(400).json({ error: 'A first name of 80 characters or fewer is required' });
      return;
    }

    const hasFirstName = typeof firstName === 'string' && firstName.trim() !== '';

    const { data: authData, error } = await this.getClient().auth.signInAnonymously(
      hasFirstName ? { options: { data: { first_name: firstName.trim() } } } : {}
    );
    if (error || !authData.session || !authData.user) {
      response.status(502).json({ error: 'Anonymous authentication is unavailable' });
      return;
    }

    response.status(201).json(sessionResponse(authData.session, authData.user));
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

    response.status(200).json(sessionResponse(data.session, data.user));
  };

  public updateAnonymousFirstName = async (request: Request, response: Response): Promise<void> => {
    const firstName = request.body?.firstName;
    const refreshToken = request.body?.refreshToken;
    const accessToken = request
      .header('Authorization')
      ?.replace(/^Bearer\s+/, '')
      .trim();
    if (
      typeof firstName !== 'string' ||
      firstName.trim() === '' ||
      firstName.trim().length > 80 ||
      typeof refreshToken !== 'string' ||
      refreshToken.trim() === '' ||
      !accessToken
    ) {
      response.status(400).json({ error: 'A first name and session are required' });
      return;
    }

    const client = this.getClient();
    const { data: sessionData, error: sessionError } = await client.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken
    });
    if (sessionError || !sessionData.session || !sessionData.user) {
      response.status(401).json({ error: 'The session could not be updated' });
      return;
    }
    if (sessionData.user.is_anonymous !== true) {
      response.status(403).json({ error: 'Only anonymous sessions can set this name' });
      return;
    }

    const { data, error } = await client.auth.updateUser({
      data: { first_name: firstName.trim() }
    });
    if (error || !data.user) {
      response.status(502).json({ error: 'The first name could not be saved' });
      return;
    }

    response.status(200).json(sessionResponse(sessionData.session, data.user));
  };

  public session = (request: AuthenticatedRequest, response: Response): void => {
    response.status(200).json({ user: request.authUser });
  };
}

export const authController = new AuthController();
