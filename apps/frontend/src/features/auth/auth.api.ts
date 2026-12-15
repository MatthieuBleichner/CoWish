export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number | null;
  user: { id: string; isAnonymous: boolean; firstName?: string | null };
}

const storageKey = 'cowish-auth-session';
let sessionPromise: Promise<AuthSession> | undefined;

const apiBaseUrl = (import.meta.env?.VITE_API_URL ?? '').replace(/\/+$/, '');

const isSession = (value: unknown): value is AuthSession => {
  if (!value || typeof value !== 'object') return false;
  const session = value as Record<string, unknown>;
  const user = session.user;
  return (
    typeof session.accessToken === 'string' &&
    typeof session.refreshToken === 'string' &&
    (typeof session.expiresAt === 'number' || session.expiresAt === null) &&
    !!user &&
    typeof user === 'object' &&
    typeof (user as Record<string, unknown>).id === 'string' &&
    typeof (user as Record<string, unknown>).isAnonymous === 'boolean'
  );
};

const readStoredSession = (): AuthSession | undefined => {
  if (typeof window === 'undefined') return undefined;
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (!stored) return undefined;
    const parsed: unknown = JSON.parse(stored);
    return isSession(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
};

const storeSession = (session: AuthSession): AuthSession => {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(storageKey, JSON.stringify(session));
  }
  return session;
};

const requestSession = async (
  path: string,
  body: unknown,
  accessToken?: string
): Promise<AuthSession> => {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {})
    },
    body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error(`Authentication failed with status ${response.status}`);
  const session: unknown = await response.json();
  if (!isSession(session)) throw new Error('Invalid authentication response');
  return storeSession(session);
};

export const createAnonymousSession = (firstName?: string): Promise<AuthSession> =>
  requestSession('/api/auth/anonymous', firstName ? { firstName } : {});

export const updateAnonymousFirstName = (firstName: string): Promise<AuthSession> => {
  const session = readStoredSession();
  if (!session) throw new Error('AUTHENTICATION_REQUIRED');
  return requestSession(
    '/api/auth/anonymous/name',
    {
      firstName,
      refreshToken: session.refreshToken
    },
    session.accessToken
  );
};

const refreshSession = (session: AuthSession): Promise<AuthSession> =>
  requestSession('/api/auth/refresh', { refreshToken: session.refreshToken });

const hasUsableAccessToken = (session: AuthSession): boolean =>
  session.expiresAt === null || session.expiresAt * 1000 > Date.now() + 30_000;

export const getStoredAccessToken = (): string | undefined => readStoredSession()?.accessToken;

export const getStoredUserId = (): string | undefined => {
  const session = readStoredSession();
  return session && hasUsableAccessToken(session) ? session.user.id : undefined;
};

export const ensureAuthenticatedSession = (options?: {
  createAnonymous?: boolean;
}): Promise<AuthSession> => {
  if (sessionPromise) return sessionPromise;

  sessionPromise = (async () => {
    const stored = readStoredSession();
    if (stored && hasUsableAccessToken(stored)) return stored;
    if (stored) {
      try {
        return await refreshSession(stored);
      } catch {
        if (stored.user.isAnonymous === false) throw new Error('The authenticated session expired');
        window.localStorage.removeItem(storageKey);
      }
    }
    if (options?.createAnonymous) return createAnonymousSession();
    throw new Error('AUTHENTICATION_REQUIRED');
  })().finally(() => {
    sessionPromise = undefined;
  });

  return sessionPromise;
};
