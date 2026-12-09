import { Request, Response } from 'express';
import { ollamaConfig } from '../config/ollama';
import { ChatModel } from '../models/ChatModel';
import { ChatStreamEvent, pipeChatEvents, toErrorResponse } from '../services/ChatEventStream';
import { buildChatMessages } from '../services/ChatPromptBuilder';
import { parseChatMessages } from '../services/ChatRequestValidator';
import { OllamaService } from '../services/OllamaService';

export class ChatController {
  static async getStatus(_req: Request, res: Response): Promise<void> {
    res.json(await OllamaService.getStatus());
  }

  /** Responde en streaming NDJSON (ver ChatStreamEvent): `meta`, el texto en `delta`s y `done` o `error`. */
  static async chat(req: Request, res: Response): Promise<void> {
    const parsed = parseChatMessages(req.body);
    if (!parsed.ok) {
      res.status(400).json({ message: parsed.error, error: 'INVALID_CHAT_REQUEST' });
      return;
    }

    const clientGone = ChatController.abortWhenClientDisconnects(res);
    try {
      const context = await ChatModel.buildContext(parsed.messages, req.user?.id);
      const stream = await OllamaService.openChatStream(buildChatMessages(context, parsed.messages), clientGone);

      ChatController.startNdjsonStream(res);
      await pipeChatEvents(stream, (event) => ChatController.writeEvent(res, event), {
        model: ollamaConfig.model,
        parts: context.relevantParts,
        signal: clientGone
      });
      res.end();
    } catch (error) {
      ChatController.sendErrorUnlessClientGone(res, error, clientGone);
    }
  }

  /** Señal que se aborta si el cliente cierra la conexión antes de tiempo; cancela la generación en Ollama. */
  private static abortWhenClientDisconnects(res: Response): AbortSignal {
    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });
    return controller.signal;
  }

  private static startNdjsonStream(res: Response): void {
    res.status(200);
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    // Evita que Nginx acumule la respuesta: el texto debe llegar al navegador a medida que se genera.
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();
  }

  private static writeEvent(res: Response, event: ChatStreamEvent): void {
    res.write(`${JSON.stringify(event)}\n`);
  }

  private static sendErrorUnlessClientGone(res: Response, error: unknown, clientGone: AbortSignal): void {
    if (clientGone.aborted) return;
    if (res.headersSent) {
      console.error('[ChatController.chat] Error después de iniciar el streaming', error);
      res.end();
      return;
    }

    const { status, body } = toErrorResponse(error);
    if (status >= 500 && body.error === 'CHAT_ERROR') {
      console.error('[ChatController.chat]', error);
    } else {
      console.warn(`[ChatController.chat] ${body.error}: ${body.message}`);
    }
    res.status(status).json(body);
  }
}
