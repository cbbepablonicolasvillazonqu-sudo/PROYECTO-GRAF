export interface ChatPartReference {
  id: number;
  name: string;
  oem_number: string;
  brand: string;
  final_price: number;
  stock: number;
  image_url: string;
}

export type ChatStreamEvent =
  | { type: 'meta'; model: string; parts: ChatPartReference[] }
  | { type: 'delta'; content: string }
  | { type: 'done' }
  | { type: 'error'; message: string };

const DEFAULT_ERROR_MESSAGE = 'Error desconocido del asistente.';
const CONNECTION_LOST_MESSAGE = 'Se perdió la conexión con el servidor del asistente.';

/** Fallo de red al hablar con el backend del asistente (no un error de la aplicación). */
export class ChatConnectionError extends Error {
  constructor(message: string, cause: unknown) {
    super(message, { cause });
    this.name = 'ChatConnectionError';
  }
}

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const isPartReference = (value: unknown): value is ChatPartReference =>
  isRecord(value) &&
  typeof value['id'] === 'number' &&
  typeof value['name'] === 'string' &&
  typeof value['oem_number'] === 'string' &&
  typeof value['brand'] === 'string' &&
  typeof value['final_price'] === 'number' &&
  typeof value['stock'] === 'number' &&
  typeof value['image_url'] === 'string';

const toStreamEvents = (raw: unknown): ChatStreamEvent[] => {
  if (!isRecord(raw)) return [];

  switch (raw['type']) {
    case 'meta': {
      const parts = Array.isArray(raw['parts']) ? raw['parts'].filter(isPartReference) : [];
      return [{ type: 'meta', model: String(raw['model'] ?? ''), parts }];
    }
    case 'delta':
      return typeof raw['content'] === 'string' ? [{ type: 'delta', content: raw['content'] }] : [];
    case 'done':
      return [{ type: 'done' }];
    case 'error':
      return [{ type: 'error', message: String(raw['message'] ?? DEFAULT_ERROR_MESSAGE) }];
    default:
      return [];
  }
};

const parseLine = (line: string): ChatStreamEvent[] => {
  if (!line.trim()) return [];
  try {
    return toStreamEvents(JSON.parse(line));
  } catch {
    return [];
  }
};

/** Convierte trozos de texto NDJSON (una línea JSON por evento) en eventos del asistente. */
export class NdjsonEventParser {
  private buffer = '';

  push(chunk: string): ChatStreamEvent[] {
    this.buffer += chunk;
    const lines = this.buffer.split('\n');
    this.buffer = lines.pop() ?? '';
    return lines.flatMap(parseLine);
  }

  flush(): ChatStreamEvent[] {
    const rest = this.buffer;
    this.buffer = '';
    return parseLine(rest);
  }
}

const readChunk = async (reader: ReadableStreamDefaultReader<Uint8Array>): Promise<ReadableStreamReadResult<Uint8Array>> => {
  try {
    return await reader.read();
  } catch (error) {
    throw new ChatConnectionError(CONNECTION_LOST_MESSAGE, error);
  }
};

/**
 * Lee el cuerpo NDJSON completo y entrega cada evento. Solo los fallos de lectura se traducen a
 * ChatConnectionError: un error lanzado por `onEvent` sale tal cual, para no disfrazarlo de fallo de red.
 */
export async function readNdjsonEvents(
  body: ReadableStream<Uint8Array>,
  onEvent: (event: ChatStreamEvent) => void
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  const parser = new NdjsonEventParser();

  for (let chunk = await readChunk(reader); !chunk.done; chunk = await readChunk(reader)) {
    parser.push(decoder.decode(chunk.value, { stream: true })).forEach(onEvent);
  }
  parser.push(decoder.decode()).forEach(onEvent);
  parser.flush().forEach(onEvent);
}
