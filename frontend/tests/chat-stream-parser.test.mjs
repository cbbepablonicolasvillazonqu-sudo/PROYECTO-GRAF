import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ChatConnectionError, NdjsonEventParser, readNdjsonEvents } from '../src/app/services/chat-stream-parser';

const part = { id: 1, name: 'Pastillas', oem_number: '04465-0K360', brand: 'Brembo', final_price: 61.2, stock: 14, image_url: '' };

const streamOf = (chunks) =>
  new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(typeof chunk === 'string' ? new TextEncoder().encode(chunk) : chunk);
      controller.close();
    }
  });

const collectEvents = async (body) => {
  const events = [];
  await readNdjsonEvents(body, (event) => events.push(event));
  return events;
};

test('emite eventos completos y retiene la línea partida hasta que llegue el resto', () => {
  const parser = new NdjsonEventParser();

  assert.deepEqual(parser.push('{"type":"delta","content":"Hola"}\n{"type":"del'), [{ type: 'delta', content: 'Hola' }]);
  assert.deepEqual(parser.push('ta","content":" mundo"}\n{"type":"done"}\n'), [
    { type: 'delta', content: ' mundo' },
    { type: 'done' }
  ]);
});

test('flush entrega la última línea aunque no termine en salto de línea', () => {
  const parser = new NdjsonEventParser();
  assert.deepEqual(parser.push('{"type":"done"}'), []);
  assert.deepEqual(parser.flush(), [{ type: 'done' }]);
});

test('interpreta el evento meta con las piezas consultadas', () => {
  const parser = new NdjsonEventParser();
  assert.deepEqual(parser.push(`${JSON.stringify({ type: 'meta', model: 'gemma3', parts: [part] })}\n`), [
    { type: 'meta', model: 'gemma3', parts: [part] }
  ]);
});

test('descarta del evento meta las piezas con campos faltantes o de otro tipo', () => {
  const parser = new NdjsonEventParser();
  const { brand: _brand, ...withoutBrand } = part;
  const invalidParts = [withoutBrand, { ...part, image_url: 42 }, { ...part, final_price: '61.2' }, 'pieza'];

  assert.deepEqual(parser.push(`${JSON.stringify({ type: 'meta', model: 'gemma3', parts: [...invalidParts, part] })}\n`), [
    { type: 'meta', model: 'gemma3', parts: [part] }
  ]);
});

test('usa valores por defecto si faltan el modelo o el mensaje de error', () => {
  const parser = new NdjsonEventParser();
  assert.deepEqual(parser.push('{"type":"meta"}\n{"type":"error"}\n'), [
    { type: 'meta', model: '', parts: [] },
    { type: 'error', message: 'Error desconocido del asistente.' }
  ]);
});

test('ignora líneas vacías, JSON inválido y eventos desconocidos', () => {
  const parser = new NdjsonEventParser();
  assert.deepEqual(parser.push('\n{no es json}\n{"type":"otro"}\n{"type":"delta"}\n'), []);
});

test('interpreta el evento de error', () => {
  const parser = new NdjsonEventParser();
  assert.deepEqual(parser.push('{"type":"error","message":"Ollama caído"}\n'), [{ type: 'error', message: 'Ollama caído' }]);
});

test('readNdjsonEvents lee el cuerpo completo aunque un carácter multibyte quede partido entre trozos', async () => {
  const [firstByte, secondByte] = new TextEncoder().encode('ñ');
  const body = streamOf(['{"type":"delta","content":"', new Uint8Array([firstByte]), new Uint8Array([secondByte]), '"}\n{"type":"done"}']);

  assert.deepEqual(await collectEvents(body), [{ type: 'delta', content: 'ñ' }, { type: 'done' }]);
});

test('readNdjsonEvents traduce un fallo de lectura en ChatConnectionError', async () => {
  const failingBody = new ReadableStream({
    pull(controller) {
      controller.error(new TypeError('network error'));
    }
  });

  await assert.rejects(collectEvents(failingBody), (error) => error instanceof ChatConnectionError && error.cause instanceof TypeError);
});

test('readNdjsonEvents no disfraza de fallo de conexión un error lanzado al procesar un evento', async () => {
  const bug = new TypeError('fallo al aplicar el evento');
  const body = streamOf(['{"type":"done"}\n']);

  await assert.rejects(
    readNdjsonEvents(body, () => {
      throw bug;
    }),
    (error) => error === bug
  );
});
