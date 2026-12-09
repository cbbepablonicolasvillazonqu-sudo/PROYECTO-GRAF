import type { ChatPartReference } from '../../services/chat-stream-parser';
import { isPartReference, isRecord } from '../../services/chat-stream-parser';

/** Persistencia de la conversación en la pestaña, separada por usuario y validada al leerla. */

export interface StoredMessage {
  role: 'user' | 'assistant';
  content: string;
  parts: ChatPartReference[];
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const DEFAULT_STORAGE_KEY = 'autoparts_chat';

const isStoredRole = (value: unknown): value is StoredMessage['role'] => value === 'user' || value === 'assistant';

const toStoredMessages = (raw: unknown): StoredMessage[] => {
  if (!isRecord(raw) || !isStoredRole(raw['role']) || typeof raw['content'] !== 'string') return [];
  const parts = Array.isArray(raw['parts']) ? raw['parts'].filter(isPartReference) : [];
  return [{ role: raw['role'], content: raw['content'], parts }];
};

const parseJson = (raw: string): unknown => {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

/** Devuelve solo los mensajes válidos de la conversación guardada de `ownerId` (null = visitante). */
export function parseStoredConversation(raw: string | null, ownerId: number | null): StoredMessage[] {
  if (raw === null) return [];
  const stored = parseJson(raw);
  if (!isRecord(stored) || stored['ownerId'] !== ownerId || !Array.isArray(stored['messages'])) return [];
  return stored['messages'].flatMap(toStoredMessages);
}

export class ChatConversationStore {
  private readonly getStorage: () => StorageLike;
  private readonly key: string;

  /** `getStorage` se invoca en cada uso porque el solo acceso a sessionStorage puede lanzar (modo privado). */
  constructor(getStorage: () => StorageLike, key: string = DEFAULT_STORAGE_KEY) {
    this.getStorage = getStorage;
    this.key = key;
  }

  load(ownerId: number | null): StoredMessage[] {
    try {
      return parseStoredConversation(this.getStorage().getItem(this.key), ownerId);
    } catch {
      return [];
    }
  }

  save(ownerId: number | null, messages: StoredMessage[]): void {
    try {
      this.getStorage().setItem(this.key, JSON.stringify({ ownerId, messages }));
    } catch {
      // Almacenamiento no disponible o lleno: la conversación sigue en memoria.
    }
  }

  clear(): void {
    try {
      this.getStorage().removeItem(this.key);
    } catch {
      // Almacenamiento no disponible: no hay nada que limpiar.
    }
  }
}
