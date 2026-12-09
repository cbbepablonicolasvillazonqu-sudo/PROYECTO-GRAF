import { isRecord } from './typeGuards';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export type ChatRequestResult = { ok: true; messages: ChatTurn[] } | { ok: false; error: string };

export const CHAT_LIMITS = {
  maxHistoryMessages: 12,
  maxUserContentLength: 2000,
  maxAssistantContentLength: 4000
} as const;

const isChatRole = (value: unknown): value is ChatTurn['role'] => value === 'user' || value === 'assistant';

type ChatTurnResult = { ok: true; turn: ChatTurn } | { ok: false; error: string };

const toChatTurn = (raw: unknown): ChatTurnResult => {
  if (!isRecord(raw) || !isChatRole(raw.role) || typeof raw.content !== 'string') {
    return { ok: false, error: 'Cada mensaje debe tener role "user" o "assistant" y un content de texto.' };
  }

  const content = raw.content.trim();
  if (raw.role === 'user' && content.length > CHAT_LIMITS.maxUserContentLength) {
    return { ok: false, error: `El mensaje supera el máximo de ${CHAT_LIMITS.maxUserContentLength} caracteres.` };
  }

  return { ok: true, turn: { role: raw.role, content: content.slice(0, CHAT_LIMITS.maxAssistantContentLength) } };
};

export function parseChatMessages(payload: unknown): ChatRequestResult {
  if (!isRecord(payload) || !Array.isArray(payload.messages) || payload.messages.length === 0) {
    return { ok: false, error: 'Se requiere un arreglo "messages" con al menos un mensaje.' };
  }

  const messages: ChatTurn[] = [];
  for (const raw of payload.messages) {
    const result = toChatTurn(raw);
    if (!result.ok) return { ok: false, error: result.error };
    messages.push(result.turn);
  }

  const lastMessage = messages[messages.length - 1];
  if (lastMessage.role !== 'user' || !lastMessage.content) {
    return { ok: false, error: 'El último mensaje debe ser una consulta del usuario con texto.' };
  }

  return { ok: true, messages: messages.slice(-CHAT_LIMITS.maxHistoryMessages) };
}
