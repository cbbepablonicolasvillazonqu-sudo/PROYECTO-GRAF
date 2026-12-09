import { ollamaConfig } from '../config/ollama';
import { isRecord } from './typeGuards';

export interface OllamaMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface OllamaStatus {
  online: boolean;
  model: string;
  modelAvailable: boolean;
}

export type OllamaErrorCode = 'OLLAMA_UNAVAILABLE' | 'OLLAMA_MODEL_NOT_FOUND' | 'OLLAMA_ERROR';

export type TextStream = AsyncGenerator<string, void, undefined>;

export class OllamaError extends Error {
  readonly code: OllamaErrorCode;

  constructor(message: string, code: OllamaErrorCode, cause?: unknown) {
    super(message, { cause });
    this.name = 'OllamaError';
    this.code = code;
  }
}

interface OllamaChatChunk {
  content: string;
  done: boolean;
}

const EMPTY_CHUNK: OllamaChatChunk = { content: '', done: false };

const matchesModel = (installed: string, wanted: string): boolean =>
  installed === wanted || installed === `${wanted}:latest`;

const installedModelNames = (body: unknown): string[] => {
  if (!isRecord(body) || !Array.isArray(body.models)) return [];
  return body.models
    .map((entry) => (isRecord(entry) ? entry.name : undefined))
    .filter((name): name is string => typeof name === 'string');
};

const toChatChunk = (raw: unknown): OllamaChatChunk => {
  if (!isRecord(raw)) return EMPTY_CHUNK;
  if (typeof raw.error === 'string') {
    throw new OllamaError(`Ollama: ${raw.error}`, 'OLLAMA_ERROR');
  }
  const content = isRecord(raw.message) && typeof raw.message.content === 'string' ? raw.message.content : '';
  return { content, done: raw.done === true };
};

const parseLine = (line: string): OllamaChatChunk => (line.trim() ? toChatChunk(JSON.parse(line)) : EMPTY_CHUNK);

/** Separa el cuerpo en líneas completas, aunque una línea llegue repartida en varios trozos. */
async function* readLines(body: ReadableStream<Uint8Array>): AsyncGenerator<string, void, undefined> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let pending = '';

  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      const lines = (pending + decoder.decode(chunk.value, { stream: true })).split('\n');
      pending = lines.pop() ?? '';
      yield* lines;
    }
    yield pending + decoder.decode();
  } finally {
    reader.releaseLock();
  }
}

async function* readChatText(body: ReadableStream<Uint8Array>): TextStream {
  for await (const line of readLines(body)) {
    const chunk = parseLine(line);
    if (chunk.content) yield chunk.content;
    if (chunk.done) return;
  }
}

const postChatRequest = async (messages: OllamaMessage[], signal: AbortSignal): Promise<Response> => {
  const { baseUrl, model, temperature, contextWindow, keepAlive } = ollamaConfig;
  try {
    return await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages, stream: true, keep_alive: keepAlive, options: { temperature, num_ctx: contextWindow } }),
      signal
    });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new OllamaError(
      `No se pudo conectar con Ollama en ${baseUrl}. Verifica que el servicio esté en ejecución.`,
      'OLLAMA_UNAVAILABLE',
      error
    );
  }
};

const assertChatResponseOk = async (response: Response): Promise<ReadableStream<Uint8Array>> => {
  if (response.ok && response.body) return response.body;

  if (response.status === 404) {
    const { model } = ollamaConfig;
    throw new OllamaError(`El modelo "${model}" no está instalado en Ollama. Ejecuta: ollama pull ${model}`, 'OLLAMA_MODEL_NOT_FOUND');
  }
  const detail = await response.text().catch(() => '');
  throw new OllamaError(`Ollama respondió con estado ${response.status}. ${detail}`.trim(), 'OLLAMA_ERROR');
};

export class OllamaService {
  static async getStatus(): Promise<OllamaStatus> {
    const { baseUrl, model, statusTimeoutMs } = ollamaConfig;
    const offline: OllamaStatus = { online: false, model, modelAvailable: false };
    try {
      const response = await fetch(`${baseUrl}/api/tags`, { signal: AbortSignal.timeout(statusTimeoutMs) });
      if (!response.ok) return offline;
      const modelAvailable = installedModelNames(await response.json()).some((name) => matchesModel(name, model));
      return { online: true, model, modelAvailable };
    } catch {
      return offline;
    }
  }

  /**
   * Abre una conversación en streaming con Ollama. La petición HTTP se resuelve antes de
   * devolver el generador, para que el controlador pueda responder con un código de error
   * real si Ollama está apagado o el modelo no existe.
   */
  static async openChatStream(messages: OllamaMessage[], signal: AbortSignal): Promise<TextStream> {
    const response = await postChatRequest(messages, signal);
    return readChatText(await assertChatResponseOk(response));
  }
}
