import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { AddressInfo } from 'node:net';

import { app } from '../src/app.js';

let baseUrl: string;
let server: ReturnType<typeof app.listen>;

before(async () => {
  server = app.listen(0);
  await new Promise<void>(resolve => server.once('listening', resolve));

  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close(error => (error ? reject(error) : resolve()));
  });
});

test('GET /api/health returns the API status', async () => {
  const response = await fetch(`${baseUrl}/api/health`);

  assert.equal(response.status, 200);
  assert.equal(response.headers.get('access-control-allow-origin'), '*');
  assert.deepEqual(await response.json(), { status: 'ok' });
});

test('unknown routes return a JSON 404', async () => {
  const response = await fetch(`${baseUrl}/unknown`);

  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: 'Route not found' });
});

test('visitors can consult the public product collection', async () => {
  const response = await fetch(
    `${baseUrl}/api/wishlists/d684a3a9-fdfb-4f67-8c53-7f82401657aa/products`
  );

  assert.equal(response.status, 200);
  assert.ok(Array.isArray((await response.json()).products));
});

test('the legacy unscoped product route is no longer available', async () => {
  const response = await fetch(`${baseUrl}/api/products`);

  assert.equal(response.status, 404);
});

test('wishlist collection requires an authenticated user', async () => {
  const response = await fetch(`${baseUrl}/api/wishlists`);

  assert.equal(response.status, 401);
});

test('wishlist creation requires the automatically created authenticated session', async () => {
  const response = await fetch(`${baseUrl}/api/wishlists`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Weekend getaway' })
  });

  assert.equal(response.status, 401);
});
