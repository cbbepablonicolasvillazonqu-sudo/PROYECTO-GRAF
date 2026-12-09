import { test } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { authenticateJWT, optionalAuthJWT, signToken } from '../src/middlewares/auth.middleware';

// Dobles mínimos de Express: solo lo que usan los middlewares.
const fakeRequest = (authorization?: string) => ({ headers: { authorization }, user: undefined as unknown });

const fakeResponse = () => {
  const response = {
    statusCode: 0,
    body: undefined as unknown,
    status(code: number) {
      response.statusCode = code;
      return response;
    },
    json(body: unknown) {
      response.body = body;
      return response;
    }
  };
  return response;
};

const runMiddleware = (middleware: Function, authorization?: string) => {
  const req = fakeRequest(authorization);
  const res = fakeResponse();
  let nextCalls = 0;
  middleware(req, res, () => nextCalls++);
  return { req, res, nextCalls };
};

const buyer = { id: 3, email: 'comprador@autoparts.com', role: 'BUYER' as const, name: 'Comprador' };

test('authenticateJWT responde 401 UNAUTHORIZED sin cabecera o con otro esquema', () => {
  for (const header of [undefined, '', `Basic ${signToken(buyer)}`]) {
    const { res, nextCalls } = runMiddleware(authenticateJWT, header);
    assert.equal(res.statusCode, 401);
    assert.deepEqual(res.body, {
      message: 'Token de autenticación no proporcionado o formato inválido.',
      error: 'UNAUTHORIZED'
    });
    assert.equal(nextCalls, 0);
  }
});

test('authenticateJWT responde 401 INVALID_TOKEN con un token inválido', () => {
  const { res, nextCalls } = runMiddleware(authenticateJWT, `Bearer ${jwt.sign(buyer, 'otra-clave')}`);
  assert.equal(res.statusCode, 401);
  assert.deepEqual(res.body, { message: 'Token inválido o expirado.', error: 'INVALID_TOKEN' });
  assert.equal(nextCalls, 0);
});

test('authenticateJWT asigna el usuario y continúa con un token válido', () => {
  const { req, res, nextCalls } = runMiddleware(authenticateJWT, `Bearer ${signToken(buyer)}`);
  assert.deepEqual(req.user, buyer);
  assert.equal(res.statusCode, 0);
  assert.equal(nextCalls, 1);
});

test('optionalAuthJWT deja pasar al visitante sin cabecera', () => {
  const { req, nextCalls } = runMiddleware(optionalAuthJWT);
  assert.equal(req.user, undefined);
  assert.equal(nextCalls, 1);
});

test('optionalAuthJWT asigna el usuario con un token válido', () => {
  const { req, nextCalls } = runMiddleware(optionalAuthJWT, `Bearer ${signToken(buyer)}`);
  assert.deepEqual(req.user, buyer);
  assert.equal(nextCalls, 1);
});

test('optionalAuthJWT trata un token inválido como visitante', () => {
  const { req, res, nextCalls } = runMiddleware(optionalAuthJWT, 'Bearer basura');
  assert.equal(req.user, undefined);
  assert.equal(res.statusCode, 0);
  assert.equal(nextCalls, 1);
});
