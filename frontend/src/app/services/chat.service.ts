import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { ChatConnectionError, ChatStreamEvent, isRecord, readNdjsonEvents } from './chat-stream-parser';

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatStatus {
  online: boolean;
  model: string;
  modelAvailable: boolean;
}

const UNREACHABLE_SERVER_MESSAGE = 'No se pudo contactar al servidor del asistente. Verifica que el backend esté en ejecución.';

const readErrorMessage = async (response: Response): Promise<string> => {
  const fallback = `El asistente no respondió (HTTP ${response.status}).`;
  try {
    const body: unknown = await response.json();
    return isRecord(body) && typeof body['message'] === 'string' ? body['message'] : fallback;
  } catch {
    return fallback;
  }
};

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  constructor(private api: ApiService, private http: HttpClient) {}

  getStatus(): Observable<ChatStatus> {
    return this.http.get<ChatStatus>(`${this.api.apiUrl}/chat/status`);
  }

  /**
   * Envía la conversación y entrega cada evento a medida que llega.
   * Usa fetch porque HttpClient no expone el cuerpo de la respuesta en streaming.
   * Los fallos de red llegan como ChatConnectionError; los rechazos del backend, como Error con su mensaje.
   */
  async streamChat(messages: ChatTurn[], onEvent: (event: ChatStreamEvent) => void, signal: AbortSignal): Promise<void> {
    const response = await this.postChat(messages, signal);
    if (!response.ok || !response.body) {
      throw new Error(await readErrorMessage(response));
    }
    await readNdjsonEvents(response.body, onEvent);
  }

  private async postChat(messages: ChatTurn[], signal: AbortSignal): Promise<Response> {
    try {
      return await fetch(`${this.api.apiUrl}/chat`, {
        method: 'POST',
        headers: this.buildHeaders(),
        body: JSON.stringify({ messages }),
        signal
      });
    } catch (error) {
      if (signal.aborted) throw error;
      throw new ChatConnectionError(UNREACHABLE_SERVER_MESSAGE, error);
    }
  }

  private buildHeaders(): Record<string, string> {
    const authorization = this.api.authorizationHeader;
    return authorization
      ? { 'Content-Type': 'application/json', Authorization: authorization }
      : { 'Content-Type': 'application/json' };
  }
}
