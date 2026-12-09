import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { AddressInfo } from 'node:net';
import app from '../src/app';

const server = app.listen(0);
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
after(() => server.close());

const post = (path: string, body: string) =>
  fetch(`${base}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });

test('un JSON inválido responde 400 con su propio código, no como error interno', async () => {
  const res = await post('/api/v1/auth/login', '{"email":');
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error, 'INVALID_JSON');
});

test('un cuerpo demasiado grande responde 413', async () => {
  const res = await post('/api/v1/auth/login', JSON.stringify({ email: 'x'.repeat(11 * 1024 * 1024) }));
  assert.equal(res.status, 413);
});

test('una ruta inexistente responde 404 en JSON', async () => {
  const res = await fetch(`${base}/ruta/inexistente`);
  assert.equal(res.status, 404);
  assert.equal((await res.json()).error, 'NOT_FOUND');
});
