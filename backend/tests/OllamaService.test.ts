import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { ollamaConfig } from '../src/config/ollama';
import { OllamaService, OllamaError } from '../src/services/OllamaService';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

const streamOf = (pieces: string[]): ReadableStream<Uint8Array> => {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      for (const piece of pieces) controller.enqueue(encoder.encode(piece));
      controller.close();
    }
  });
};

const stubFetch = (response: Response | Error): void => {
  globalThis.fetch = async () => {
    if (response instanceof Error) throw response;
    return response;
  };
};

const collect = async (stream: AsyncIterable<string>): Promise<string[]> => {
  const out: string[] = [];
  for await (const piece of stream) out.push(piece);
  return out;
};

const isOllamaError = (code: OllamaError['code']) => (error: unknown) => error instanceof OllamaError && error.code === code;

const userMessage = [{ role: 'user' as const, content: 'Hola' }];

test('emite los fragmentos de texto aunque las líneas NDJSON lleguen partidas', async () => {
  stubFetch(
    new Response(
      streamOf([
        '{"message":{"content":"Hola"},"done":false}\n{"message":{"con',
        'tent":", ¿qué"},"done":false}\n',
        '{"message":{"content":" buscas?"},"done":false}\n{"done":true}\n'
      ])
    )
  );

  const stream = await OllamaService.openChatStream(userMessage, new AbortController().signal);
  assert.deepEqual(await collect(stream), ['Hola', ', ¿qué', ' buscas?']);
});

test('emite la última línea aunque no termine en salto de línea', async () => {
  stubFetch(new Response(streamOf(['{"message":{"content":"Hola"}}\n{"message":{"content":" final"}}'])));

  const stream = await OllamaService.openChatStream(userMessage, new AbortController().signal);
  assert.deepEqual(await collect(stream), ['Hola', ' final']);
});

test('lanza OllamaError si una línea del stream trae un error', async () => {
  stubFetch(new Response(streamOf(['{"message":{"content":"Hola"}}\n{"error":"out of memory"}\n'])));

  const stream = await OllamaService.openChatStream(userMessage, new AbortController().signal);
  await assert.rejects(collect(stream), (error: unknown) => isOllamaError('OLLAMA_ERROR')(error) && /out of memory/.test(String(error)));
});

test('traduce un 404 de Ollama en modelo no instalado', async () => {
  stubFetch(new Response('{"error":"model not found"}', { status: 404 }));

  await assert.rejects(
    OllamaService.openChatStream(userMessage, new AbortController().signal),
    isOllamaError('OLLAMA_MODEL_NOT_FOUND')
  );
});

test('traduce otro estado de error de Ollama incluyendo su detalle', async () => {
  stubFetch(new Response('servidor saturado', { status: 500 }));

  await assert.rejects(
    OllamaService.openChatStream(userMessage, new AbortController().signal),
    (error: unknown) => isOllamaError('OLLAMA_ERROR')(error) && /500.*servidor saturado/.test(String(error))
  );
});

test('traduce un fallo de conexión en servicio no disponible y conserva la causa', async () => {
  const networkFailure = new TypeError('fetch failed');
  stubFetch(networkFailure);

  await assert.rejects(
    OllamaService.openChatStream(userMessage, new AbortController().signal),
    (error: unknown) => isOllamaError('OLLAMA_UNAVAILABLE')(error) && error instanceof Error && error.cause === networkFailure
  );
});

test('getStatus informa en línea cuando el modelo configurado está instalado', async () => {
  stubFetch(Response.json({ models: [{ name: `${ollamaConfig.model}:latest` }] }));
  assert.deepEqual(await OllamaService.getStatus(), { online: true, model: ollamaConfig.model, modelAvailable: true });
});

test('getStatus informa modelo faltante cuando Ollama no lo tiene', async () => {
  stubFetch(Response.json({ models: [{ name: 'otro-modelo:latest' }] }));
  assert.deepEqual(await OllamaService.getStatus(), { online: true, model: ollamaConfig.model, modelAvailable: false });
});

test('getStatus informa sin conexión ante un fallo de red o una respuesta de error', async () => {
  stubFetch(new TypeError('fetch failed'));
  assert.equal((await OllamaService.getStatus()).online, false);

  stubFetch(new Response('error', { status: 500 }));
  assert.equal((await OllamaService.getStatus()).online, false);
});
