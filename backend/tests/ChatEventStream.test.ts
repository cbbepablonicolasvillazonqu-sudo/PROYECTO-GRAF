import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ChatStreamEvent, pipeChatEvents, toErrorResponse } from '../src/services/ChatEventStream';
import { OllamaError } from '../src/services/OllamaService';
import { CatalogPart } from '../src/services/CatalogRetrieval';

const part: CatalogPart = {
  id: 1,
  sku: 'BRM-1',
  oem_number: '04465-0K360',
  name: 'Pastillas Brembo',
  description: 'Descripción larga que no viaja al navegador',
  condition_type: 'NEW_AFTERMARKET',
  brand: 'Brembo',
  price: 68,
  discount_percent: 10,
  final_price: 61.2,
  stock: 14,
  warranty_months: 12,
  category_name: 'Frenos',
  shop_name: 'ProMotor',
  verified_seller: true,
  image_url: 'https://img/1.jpg',
  compatible_vehicles: []
};

async function* textStream(pieces: string[], failure?: Error): AsyncGenerator<string, void, undefined> {
  for (const piece of pieces) yield piece;
  if (failure) throw failure;
}

const pipeToArray = async (stream: AsyncIterable<string>, signal = new AbortController().signal): Promise<ChatStreamEvent[]> => {
  const events: ChatStreamEvent[] = [];
  await pipeChatEvents(stream, (event) => events.push(event), { model: 'gemma3', parts: [part], signal });
  return events;
};

test('emite meta con referencias resumidas de las piezas, luego el texto y done', async () => {
  assert.deepEqual(await pipeToArray(textStream(['Hola', ' mundo'])), [
    {
      type: 'meta',
      model: 'gemma3',
      parts: [
        { id: 1, name: 'Pastillas Brembo', oem_number: '04465-0K360', brand: 'Brembo', final_price: 61.2, stock: 14, image_url: 'https://img/1.jpg' }
      ]
    },
    { type: 'delta', content: 'Hola' },
    { type: 'delta', content: ' mundo' },
    { type: 'done' }
  ]);
});

test('si Ollama falla a mitad de la respuesta emite su mensaje como error y no done', async () => {
  const events = await pipeToArray(textStream(['Hola'], new OllamaError('Ollama: out of memory', 'OLLAMA_ERROR')));
  assert.deepEqual(events.slice(1), [
    { type: 'delta', content: 'Hola' },
    { type: 'error', message: 'Ollama: out of memory' }
  ]);
});

test('un error inesperado se informa con un mensaje genérico', async () => {
  const events = await pipeToArray(textStream([], new Error('detalle interno')));
  assert.deepEqual(events.at(-1), { type: 'error', message: 'Se interrumpió la respuesta del asistente.' });
});

test('no escribe el error si el cliente ya cerró la conexión', async () => {
  const abort = new AbortController();
  abort.abort();
  const events = await pipeToArray(textStream(['Hola'], new Error('aborted')), abort.signal);
  assert.ok(!events.some((event) => event.type === 'error' || event.type === 'done'));
});

test('toErrorResponse traduce cada error de Ollama a su estado HTTP', () => {
  assert.deepEqual(toErrorResponse(new OllamaError('caído', 'OLLAMA_UNAVAILABLE')), {
    status: 503,
    body: { message: 'caído', error: 'OLLAMA_UNAVAILABLE' }
  });
  assert.equal(toErrorResponse(new OllamaError('falta', 'OLLAMA_MODEL_NOT_FOUND')).status, 502);
  assert.equal(toErrorResponse(new OllamaError('otro', 'OLLAMA_ERROR')).status, 502);
});

test('toErrorResponse responde 500 genérico ante un error desconocido', () => {
  assert.deepEqual(toErrorResponse(new TypeError('x')), {
    status: 500,
    body: { message: 'Error interno del asistente.', error: 'CHAT_ERROR' }
  });
});
