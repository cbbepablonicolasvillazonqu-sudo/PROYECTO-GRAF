import { CatalogPart } from './CatalogRetrieval';
import { OllamaError, OllamaErrorCode } from './OllamaService';

/** Lo que el navegador necesita de cada pieza consultada para mostrar su ficha enlazada. */
export interface ChatPartReference {
  id: number;
  name: string;
  oem_number: string;
  brand: string;
  final_price: number;
  stock: number;
  image_url: string;
}

/** Eventos NDJSON que recibe el widget: `meta`, luego `delta`s y al final `done` o `error`. */
export type ChatStreamEvent =
  | { type: 'meta'; model: string; parts: ChatPartReference[] }
  | { type: 'delta'; content: string }
  | { type: 'done' }
  | { type: 'error'; message: string };

export interface ChatErrorResponse {
  status: number;
  body: { message: string; error: string };
}

export interface PipeOptions {
  model: string;
  parts: CatalogPart[];
  signal: AbortSignal;
}

const INTERRUPTED_MESSAGE = 'Se interrumpió la respuesta del asistente.';

const HTTP_STATUS_BY_OLLAMA_ERROR: Record<OllamaErrorCode, number> = {
  OLLAMA_UNAVAILABLE: 503,
  OLLAMA_MODEL_NOT_FOUND: 502,
  OLLAMA_ERROR: 502
};

const toPartReference = (part: CatalogPart): ChatPartReference => ({
  id: part.id,
  name: part.name,
  oem_number: part.oem_number,
  brand: part.brand,
  final_price: part.final_price,
  stock: part.stock,
  image_url: part.image_url
});

/** Respuesta HTTP para un error ocurrido antes de empezar el streaming. */
export function toErrorResponse(error: unknown): ChatErrorResponse {
  if (error instanceof OllamaError) {
    return { status: HTTP_STATUS_BY_OLLAMA_ERROR[error.code], body: { message: error.message, error: error.code } };
  }
  return { status: 500, body: { message: 'Error interno del asistente.', error: 'CHAT_ERROR' } };
}

/**
 * Reenvía el texto generado como eventos. Nunca lanza: un fallo a mitad de la respuesta se informa
 * con un evento `error`, salvo que el cliente ya se haya ido (`signal` abortada).
 */
export async function pipeChatEvents(
  stream: AsyncIterable<string>,
  write: (event: ChatStreamEvent) => void,
  { model, parts, signal }: PipeOptions
): Promise<void> {
  write({ type: 'meta', model, parts: parts.map(toPartReference) });
  try {
    for await (const content of stream) {
      write({ type: 'delta', content });
    }
    write({ type: 'done' });
  } catch (error) {
    if (signal.aborted) return;
    console.error('[ChatEventStream] Error durante el streaming', error);
    write({ type: 'error', message: error instanceof OllamaError ? error.message : INTERRUPTED_MESSAGE });
  }
}
