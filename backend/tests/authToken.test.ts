import { test } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { decodeBearerToken, signToken } from '../src/middlewares/auth.middleware';

const buyer = { id: 3, email: 'comprador@autoparts.com', role: 'BUYER' as const, name: 'Comprador' };

test('decodifica un token Bearer válido', () => {
  const user = decodeBearerToken(`Bearer ${signToken(buyer)}`);
  assert.deepEqual(user, buyer);
});

test('devuelve null sin cabecera o con formato distinto a Bearer', () => {
  assert.equal(decodeBearerToken(undefined), null);
  assert.equal(decodeBearerToken(''), null);
  assert.equal(decodeBearerToken(`Basic ${signToken(buyer)}`), null);
});

test('devuelve null con un token firmado por otra clave', () => {
  const forged = jwt.sign(buyer, 'otra-clave');
  assert.equal(decodeBearerToken(`Bearer ${forged}`), null);
});

test('devuelve null si el id del token no es un entero', () => {
  const token = jwt.sign({ ...buyer, id: 'tres' }, process.env.JWT_SECRET || 'autoparts_super_secret_jwt_key_2026_mvc');
  assert.equal(decodeBearerToken(`Bearer ${token}`), null);
});

test('devuelve null si el token no trae un rol válido', () => {
  const token = jwt.sign({ ...buyer, role: 'ROOT' }, process.env.JWT_SECRET || 'autoparts_super_secret_jwt_key_2026_mvc');
  assert.equal(decodeBearerToken(`Bearer ${token}`), null);
});
