import type { NextFunction, Request, Response } from 'express';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { logPerformance, now } from './performance.js';

export interface AuthenticatedUser {
  id: string;
  isAnonymous: boolean;
}

export interface AuthProvider {
  getUser(accessToken: string): Promise<AuthenticatedUser | undefined>;
}

const toAuthenticatedUser = (user: User): AuthenticatedUser => ({
  id: user.id,
  isAnonymous: user.is_anonymous === true
});

export class SupabaseAuthProvider implements AuthProvider {
  public constructor(private readonly client: SupabaseClient) {}

  public async getUser(accessToken: string): Promise<AuthenticatedUser | undefined> {
    const { data, error } = await this.client.auth.getUser(accessToken);
    if (error || !data.user) return undefined;
    return toAuthenticatedUser(data.user);
  }
}

export interface AuthenticatedRequest extends Request {
  authUser?: AuthenticatedUser;
}

export const requireAuthentication = (provider: AuthProvider) => {
  return async (
    request: AuthenticatedRequest,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    const header = request.header('Authorization');
    const accessToken = header?.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!accessToken) {
      response.status(401).json({ error: 'Authentication required' });
      return;
    }

    const startedAt = now();
    try {
      const user = await provider.getUser(accessToken);
      logPerformance('auth.verify', startedAt, {
        method: request.method,
        path: request.path,
        authenticated: Boolean(user)
      });
      if (!user) {
        response.status(401).json({ error: 'Invalid authentication token' });
        return;
      }
      request.authUser = user;
      next();
    } catch (error) {
      logPerformance('auth.verify', startedAt, {
        method: request.method,
        path: request.path,
        failed: true
      });
      next(error);
    }
  };
};

const requiredEnvironment = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be configured`);
  return value;
};

export const createSupabaseClient = (): SupabaseClient =>
  createClient(
    requiredEnvironment('SUPABASE_URL'),
    requiredEnvironment('SUPABASE_PUBLISHABLE_KEY'),
    {
      auth: { autoRefreshToken: false, persistSession: false }
    }
  );

class LazySupabaseAuthProvider implements AuthProvider {
  private provider: SupabaseAuthProvider | undefined;

  public async getUser(accessToken: string): Promise<AuthenticatedUser | undefined> {
    this.provider ??= new SupabaseAuthProvider(createSupabaseClient());
    return this.provider.getUser(accessToken);
  }
}

export const supabaseAuthProvider: AuthProvider = new LazySupabaseAuthProvider();
