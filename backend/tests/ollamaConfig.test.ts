import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseNumberSetting } from '../src/config/ollama';

test('parseNumberSetting usa el valor numérico configurado', () => {
  assert.equal(parseNumberSetting('4096', 8192), 4096);
  assert.equal(parseNumberSetting('0.7', 0.3), 0.7);
});

test('parseNumberSetting usa el valor por defecto si la variable falta, está vacía o no es numérica', () => {
  assert.equal(parseNumberSetting(undefined, 8192), 8192);
  assert.equal(parseNumberSetting('', 8192), 8192);
  assert.equal(parseNumberSetting('   ', 8192), 8192);
  assert.equal(parseNumberSetting('mucho', 8192), 8192);
});
