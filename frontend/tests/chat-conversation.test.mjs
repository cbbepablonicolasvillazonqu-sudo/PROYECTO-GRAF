import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  ENGINE_STATUS_VIEW,
  buildHistory,
  buildSuggestions,
  insertAfter,
  toEngineStatus,
  withoutEmptyReply
} from '../src/app/components/chatbot/chat-conversation';

let nextId = 1;
const message = (role, content) => ({ id: nextId++, role, content, html: '', parts: [], streaming: false });

test('buildHistory envía solo turnos de usuario y asistente con texto', () => {
  const messages = [message('user', 'Hola'), message('error', 'Ollama caído'), message('assistant', '   '), message('user', '¿Pastillas?')];

  assert.deepEqual(buildHistory(messages, 10), [
    { role: 'user', content: 'Hola' },
    { role: 'user', content: '¿Pastillas?' }
  ]);
});

test('buildHistory conserva solo los últimos turnos, en orden', () => {
  const messages = [message('user', 'uno'), message('assistant', 'dos'), message('user', 'tres')];
  assert.deepEqual(
    buildHistory(messages, 2).map((turn) => turn.content),
    ['dos', 'tres']
  );
});

test('withoutEmptyReply quita la respuesta vacía y conserva la que tiene texto', () => {
  const question = message('user', 'Hola');
  const emptyReply = message('assistant', '  ');
  const reply = message('assistant', 'Respuesta');

  assert.deepEqual(withoutEmptyReply([question, emptyReply], emptyReply), [question]);
  assert.deepEqual(withoutEmptyReply([question, reply], reply), [question, reply]);
});

test('insertAfter ubica el mensaje justo después del de referencia sin mutar el arreglo', () => {
  const question = message('user', 'Hola');
  const reply = message('assistant', 'Respuesta');
  const later = message('user', 'Otra');
  const error = message('error', 'Falla');
  const messages = [question, reply, later];

  assert.deepEqual(insertAfter(messages, reply, error), [question, reply, error, later]);
  assert.deepEqual(messages, [question, reply, later]);
});

test('insertAfter agrega al final si el mensaje de referencia ya no está', () => {
  const question = message('user', 'Hola');
  const error = message('error', 'Falla');
  assert.deepEqual(insertAfter([question], message('assistant', 'x'), error), [question, error]);
});

test('toEngineStatus distingue servicio caído, modelo faltante y en línea', () => {
  assert.equal(toEngineStatus({ online: false, model: 'gemma3', modelAvailable: false }), 'offline');
  assert.equal(toEngineStatus({ online: true, model: 'gemma3', modelAvailable: false }), 'missing-model');
  assert.equal(toEngineStatus({ online: true, model: 'gemma3', modelAvailable: true }), 'online');
});

test('ENGINE_STATUS_VIEW rotula cada estado e incluye el modelo cuando corresponde', () => {
  assert.equal(ENGINE_STATUS_VIEW.online.label('gemma3'), 'EN LÍNEA · GEMMA3');
  assert.equal(ENGINE_STATUS_VIEW['missing-model'].label('gemma3'), 'MODELO GEMMA3 NO INSTALADO');
  assert.equal(ENGINE_STATUS_VIEW['missing-model'].label(''), 'MODELO NO INSTALADO');
  assert.equal(ENGINE_STATUS_VIEW.offline.label('gemma3'), 'OLLAMA SIN CONEXIÓN');
  assert.equal(ENGINE_STATUS_VIEW.checking.label('gemma3'), 'VERIFICANDO MOTOR…');
});

test('buildSuggestions personaliza las consultas con el vehículo del garaje', () => {
  const suggestions = buildSuggestions('Toyota Hilux');
  assert.ok(suggestions.slice(0, 2).every((s) => s.includes('mi Toyota Hilux')));
  assert.ok(suggestions.some((s) => s.includes('OEM')));
});

test('buildSuggestions ofrece ejemplos genéricos sin vehículo', () => {
  const suggestions = buildSuggestions(null);
  assert.ok(suggestions.every((s) => !s.includes('mi ')));
  assert.equal(suggestions.length, 4);
});
