import { ensureAuthenticatedSession, getStoredAccessToken } from '../features/auth/auth.api';

const apiBaseUrl = (import.meta.env?.VITE_API_URL ?? '').replace(/\/+$/, '');

const apiUrl = (path: string): string => `${apiBaseUrl}${path}`;

export async function getJson(path: string, signal?: AbortSignal): Promise<unknown> {
  const accessToken = getStoredAccessToken();
  const response = await fetch(apiUrl(path), {
    ...(signal ? { signal } : {}),
    ...(accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : {})
  });
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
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
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
  return response.json() as Promise<unknown>;
}

export async function postPublicJson(path: string, body: unknown): Promise<unknown> {
  const response = await fetch(apiUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error(`Request failed with status ${response.status}`);
  return response.json() as Promise<unknown>;
}
