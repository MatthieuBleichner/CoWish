import assert from 'node:assert/strict';
import { test } from 'node:test';

import { requireAuthentication, type AuthProvider } from '../src/shared/auth.js';
import { AuthController } from '../src/modules/auth/auth.controller.js';

const responseRecorder = () => ({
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
});

test('creates an anonymous session with a generated alias when no name is provided', async () => {
  let receivedData: unknown;
  const controller = new AuthController(
    () =>
      ({
        auth: {
          signInAnonymously: async (input: unknown) => {
            receivedData = input;
            return {
              data: {
                session: { access_token: 'access-token', refresh_token: 'refresh-token' },
                user: { id: 'anonymous-id', is_anonymous: true }
              },
              error: null
            };
          }
        }
      }) as never,
    () => 'Guest-AB12'
  );
  const response = responseRecorder();

  await controller.anonymous({ body: {} } as never, response as never);

  assert.equal(response.statusCode, 201);
  assert.deepEqual(receivedData, { options: { data: { first_name: 'Guest-AB12' } } });
});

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
