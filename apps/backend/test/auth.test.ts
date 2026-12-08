import assert from 'node:assert/strict';
import { test } from 'node:test';

import { requireAuthentication, type AuthProvider } from '../src/shared/auth.js';

test('requires a bearer token and keeps anonymous users authenticated', async () => {
  const provider: AuthProvider = {
    getUser: async token =>
      token === 'anonymous-token' ? { id: 'anonymous-id', isAnonymous: true } : undefined
  };
  const middleware = requireAuthentication(provider);
  const response = {
    statusCode: 0,
    body: undefined as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(value: unknown) {
      this.body = value;
      return this;
    }
  };
  let nextCalled = false;
  const request = {
    headers: { authorization: 'Bearer anonymous-token' },
    header(name: string) {
      return name.toLowerCase() === 'authorization' ? this.headers.authorization : undefined;
    }
  };

  await middleware(request as never, response as never, () => {
    nextCalled = true;
  });

  assert.equal(nextCalled, true);
  assert.deepEqual((request as { authUser?: unknown }).authUser, {
    id: 'anonymous-id',
    isAnonymous: true
  });
});

test('rejects unauthenticated visitors', async () => {
  const middleware = requireAuthentication({ getUser: async () => undefined });
  let statusCode = 0;
  await middleware(
    { header: () => undefined } as never,
    { status: (code: number) => ({ json: () => (statusCode = code) }) } as never,
    () => undefined
  );
  assert.equal(statusCode, 401);
});
