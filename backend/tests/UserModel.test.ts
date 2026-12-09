import { test } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { UserModel } from '../src/models/UserModel';

const hash = bcrypt.hashSync('clave-secreta', 4);

test('acepta la contraseña correcta contra su hash bcrypt', async () => {
  assert.equal(await UserModel.verifyPassword('clave-secreta', hash), true);
});

test('rechaza una contraseña distinta', async () => {
  assert.equal(await UserModel.verifyPassword('otra-clave', hash), false);
});

test('no existe una contraseña maestra: "123456" no abre una cuenta con otro hash', async () => {
  assert.equal(await UserModel.verifyPassword('123456', hash), false);
});

test('el propio hash no sirve como contraseña', async () => {
  assert.equal(await UserModel.verifyPassword(hash, hash), false);
});

test('un valor guardado en texto plano ya no autentica', async () => {
  assert.equal(await UserModel.verifyPassword('123456', '123456'), false);
});

test('rechaza contraseña o hash vacíos', async () => {
  assert.equal(await UserModel.verifyPassword('', hash), false);
  assert.equal(await UserModel.verifyPassword('clave-secreta', ''), false);
});
