import type { ChatPartReference } from '../../services/chat-stream-parser';
import type { ChatStatus, ChatTurn } from '../../services/chat.service';

/** Reglas de la conversación del asistente, sin dependencias de Angular para poder probarlas aisladas. */

export type ChatMessageRole = 'user' | 'assistant' | 'error';

export interface ChatMessage {
  id: number;
  role: ChatMessageRole;
  content: string;
  html: string;
  parts: ChatPartReference[];
  streaming: boolean;
}

export type EngineStatus = 'checking' | 'online' | 'offline' | 'missing-model';

interface EngineStatusView {
  dotClass: string;
  label: (model: string) => string;
}

const modelName = (model: string): string => (model ? ` ${model.toUpperCase()}` : '');

export const ENGINE_STATUS_VIEW: Record<EngineStatus, EngineStatusView> = {
  checking: { dotClass: 'bg-[#9A968C]', label: () => 'VERIFICANDO MOTOR…' },
  online: { dotClass: 'bg-[#22C55E]', label: (model) => `EN LÍNEA ·${modelName(model)}` },
  offline: { dotClass: 'bg-[#C82020]', label: () => 'OLLAMA SIN CONEXIÓN' },
  'missing-model': { dotClass: 'bg-[#F59E0B]', label: (model) => `MODELO${modelName(model)} NO INSTALADO` }
};

export const toEngineStatus = (status: ChatStatus): EngineStatus => {
  if (!status.online) return 'offline';
  return status.modelAvailable ? 'online' : 'missing-model';
};

/** Los mensajes de error son avisos locales: no forman parte de la conversación con el modelo. */
export const isConversationTurn = (message: ChatMessage): message is ChatMessage & { role: ChatTurn['role'] } =>
  message.role !== 'error';

export function buildHistory(messages: ChatMessage[], maxTurns: number): ChatTurn[] {
  return messages
    .filter(isConversationTurn)
    .filter((message) => message.content.trim().length > 0)
    .map((message) => ({ role: message.role, content: message.content }))
    .slice(-maxTurns);
}

/** Quita la respuesta si terminó sin texto (se detuvo o falló antes del primer fragmento). */
export function withoutEmptyReply(messages: ChatMessage[], reply: ChatMessage): ChatMessage[] {
  return reply.content.trim() ? messages : messages.filter((message) => message !== reply);
}

export function insertAfter(messages: ChatMessage[], anchor: ChatMessage, message: ChatMessage): ChatMessage[] {
  const anchorIndex = messages.indexOf(anchor);
  const insertAt = anchorIndex >= 0 ? anchorIndex + 1 : messages.length;
  return [...messages.slice(0, insertAt), message, ...messages.slice(insertAt)];
}

export function buildSuggestions(vehicle: string | null): string[] {
  const vehicleSpecific = vehicle
    ? [`¿Qué pastillas de freno sirven para mi ${vehicle}?`, `¿Qué necesito para la mantención de mi ${vehicle}?`]
    : ['¿Qué pastillas de freno tienen para una Toyota Hilux 2020?', 'Busco bujías para un Toyota Corolla 1.8'];

  return [
    ...vehicleSpecific,
    '¿Qué diferencia hay entre un repuesto OEM y uno aftermarket?',
    '¿Cómo funciona la garantía de los repuestos?'
  ];
}
