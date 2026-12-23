import { ensureAuthenticatedSession, getStoredAccessToken } from '../features/auth/auth.api';

const apiBaseUrl = (import.meta.env?.VITE_API_URL ?? '').replace(/\/+$/, '');

const apiUrl = (path: string): string => `${apiBaseUrl}${path}`;

export class ApiError extends Error {
  public constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const readErrorMessage = async (response: Response): Promise<string> => {
  try {
    const body: unknown = await response.json();
    if (body && typeof body === 'object' && 'error' in body && typeof body.error === 'string') {
      return body.error;
    }
  } catch {
    // Keep the generic status message when the response is not JSON.
  }
  return `Request failed with status ${response.status}`;
};

export async function getJson(path: string, signal?: AbortSignal): Promise<unknown> {
  const accessToken = getStoredAccessToken();
  const response = await fetch(apiUrl(path), {
    ...(signal ? { signal } : {}),
    ...(accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : {})
  });
  if (!response.ok) throw new ApiError(await readErrorMessage(response), response.status);
  return response.json() as Promise<unknown>;
}

export async function postJson(path: string, body: unknown): Promise<unknown> {
  const session = await ensureAuthenticatedSession();
  const response = await fetch(apiUrl(path), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.accessToken}`
    },
    body: JSON.stringify(body)
  });
  if (!response.ok) throw new ApiError(await readErrorMessage(response), response.status);
  return response.json() as Promise<unknown>;
}

export async function postPublicJson(path: string, body: unknown): Promise<unknown> {
  const response = await fetch(apiUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!response.ok) throw new ApiError(await readErrorMessage(response), response.status);
  return response.json() as Promise<unknown>;
}
