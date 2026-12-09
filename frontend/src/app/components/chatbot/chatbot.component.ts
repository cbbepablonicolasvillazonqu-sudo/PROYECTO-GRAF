import { Component, ElementRef, HostListener, NgZone, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Subscription, combineLatest, distinctUntilChanged, map, skip } from 'rxjs';
import { ApiService, GarageItem } from '../../services/api.service';
import { ChatService, ChatStatus, ChatTurn } from '../../services/chat.service';
import { ChatPartReference, ChatStreamEvent } from '../../services/chat-stream-parser';
import { renderChatMarkdown } from './chat-markdown';
import {
  ChatMessage,
  ChatMessageRole,
  ENGINE_STATUS_VIEW,
  EngineStatus,
  buildHistory,
  buildSuggestions,
  insertAfter,
  isConversationTurn,
  toEngineStatus,
  withoutEmptyReply
} from './chat-conversation';
import { ChatConversationStore } from './chat-conversation-store';
import {
  StyleMap,
  VisibleArea,
  VisibleAreaTracker,
  launcherBottomGap,
  launcherPositionStyle,
  panelFrameStyle
} from './visible-area';

const MAX_HISTORY = 12;
const MAX_INPUT_LENGTH = 2000;
const TEXTAREA_MAX_HEIGHT_PX = 112;
const STICK_TO_BOTTOM_THRESHOLD_PX = 80;
const UNEXPECTED_ERROR_MESSAGE = 'Ocurrió un error inesperado al consultar al asistente.';

const vehicleLabel = (garage: GarageItem | null): string | null =>
  garage ? `${garage.make ?? ''} ${garage.model ?? ''}`.trim() || null : null;

@Component({
  selector: 'app-chatbot',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <!-- LANZADOR DEL ASISTENTE -->
    <button
      *ngIf="!panelOpen"
      #launcher
      type="button"
      (click)="openPanel()"
      aria-label="Abrir asistente técnico de repuestos"
      aria-haspopup="dialog"
      [ngStyle]="launcherStyle"
      class="fixed z-[45] no-print flex items-center gap-2.5 p-1.5 sm:pr-4 bg-[#141413] text-[#FAF8F5] border-2 border-[#C82020] shadow-[4px_4px_0px_rgba(20,20,19,0.25)] hover:bg-[#1F1E1C] transition-[bottom,background-color] animate-fade-in">
      <span class="w-10 h-10 bg-[#C82020] flex items-center justify-center" aria-hidden="true">
        <i class="fa-solid fa-headset"></i>
      </span>
      <span class="hidden sm:block text-left leading-tight">
        <span class="block font-mono text-[9px] text-[#9A968C] tracking-wider">ASISTENTE IA // OLLAMA</span>
        <span class="block text-xs font-bold">Consultar repuesto</span>
      </span>
    </button>

    <!-- PANEL DE CONVERSACIÓN -->
    <section
      *ngIf="panelOpen"
      role="dialog"
      aria-labelledby="chatbot-title"
      [ngStyle]="panelStyle"
      class="fixed z-[45] no-print inset-0 sm:inset-auto sm:right-4 sm:bottom-4 sm:w-[400px] sm:h-[min(640px,calc(100vh-6rem))] flex flex-col bg-[#F2EFE9] border-2 border-[#141413] sm:shadow-[8px_8px_0px_#141413] animate-fade-in">

      <header class="bg-[#141413] text-[#FAF8F5] px-3 py-2.5 border-b-2 border-[#C82020] flex items-center gap-3">
        <span class="w-9 h-9 shrink-0 bg-[#C82020] flex items-center justify-center" aria-hidden="true">
          <i class="fa-solid fa-headset"></i>
        </span>
        <div class="flex-1 min-w-0">
          <div class="font-mono text-[10px] text-[#C82020] font-bold tracking-wider">ASISTENTE TÉCNICO // LLM LOCAL</div>
          <h2 id="chatbot-title" class="font-display text-sm font-bold leading-tight">Consultor de Repuestos</h2>
          <div class="font-mono text-[10px] text-[#C8C3B8] flex items-center gap-1.5 mt-0.5">
            <span class="w-1.5 h-1.5 shrink-0" [ngClass]="statusDotClass" aria-hidden="true"></span>
            <span class="truncate">{{ statusLabel }}</span>
          </div>
        </div>
        <button
          type="button"
          (click)="resetConversation()"
          [disabled]="!messages.length"
          title="Nueva conversación"
          aria-label="Iniciar una nueva conversación"
          class="w-8 h-8 bg-[#2E2D2A] hover:bg-[#3D3B37] disabled:opacity-40 disabled:hover:bg-[#2E2D2A] text-white flex items-center justify-center text-xs">
          <i class="fa-solid fa-rotate-left" aria-hidden="true"></i>
        </button>
        <button
          type="button"
          (click)="closePanel()"
          aria-label="Cerrar asistente"
          class="w-8 h-8 bg-[#2E2D2A] hover:bg-[#C82020] text-white flex items-center justify-center">
          <i class="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>
      </header>

      <div
        #scroller
        role="log"
        aria-live="polite"
        [attr.aria-busy]="streaming"
        class="flex-1 overflow-y-auto px-3 py-4 space-y-4">

        <!-- ESTADO VACÍO -->
        <div *ngIf="!messages.length">
          <div class="tech-sheet p-4">
            <p class="font-display text-sm font-bold">¿Qué repuesto necesitas?</p>
            <p class="text-xs text-[#52504A] mt-1">
              Consulto el catálogo en vivo: precios, stock, números OEM y compatibilidad<span *ngIf="garage"> con tu
              <strong class="text-[#141413]">{{ garage.make }} {{ garage.model }}</strong></span>.
            </p>
          </div>
          <div class="mt-4 font-mono text-[10px] text-[#52504A] font-bold tracking-wider">CONSULTAS FRECUENTES</div>
          <div class="mt-2 flex flex-col gap-1.5">
            <button
              *ngFor="let suggestion of suggestions"
              type="button"
              (click)="send(suggestion)"
              class="text-left text-xs px-3 py-2 bg-[#FAF8F5] border border-[#C8C3B8] hover:border-[#141413] hover:bg-white transition flex items-center gap-2">
              <i class="fa-solid fa-arrow-right text-[#C82020] text-[10px]" aria-hidden="true"></i>
              <span>{{ suggestion }}</span>
            </button>
          </div>
        </div>

        <ng-container *ngFor="let message of messages; trackBy: trackById">
          <!-- MENSAJE DEL USUARIO -->
          <div *ngIf="message.role === 'user'" class="flex justify-end">
            <div class="max-w-[85%] bg-[#141413] text-[#FAF8F5] px-3 py-2 text-sm whitespace-pre-wrap break-words">{{ message.content }}</div>
          </div>

          <!-- RESPUESTA DEL ASISTENTE -->
          <div *ngIf="message.role === 'assistant'" class="max-w-[94%]">
            <div class="font-mono text-[10px] text-[#52504A] font-bold mb-1 tracking-wider">ASISTENTE</div>
            <div class="bg-[#FAF8F5] border border-[#141413] px-3 py-2 text-sm break-words">
              <div *ngIf="message.html" class="chat-prose" [innerHTML]="message.html"></div>
              <div *ngIf="!message.html && message.streaming" class="chat-typing" aria-label="El asistente está escribiendo">
                <span></span><span></span><span></span>
              </div>
            </div>

            <!-- FICHAS CONSULTADAS EN EL CATÁLOGO -->
            <div *ngIf="message.parts.length && !message.streaming" class="mt-2">
              <div class="font-mono text-[10px] text-[#52504A] font-bold mb-1 tracking-wider">FICHAS CONSULTADAS</div>
              <div class="flex flex-col gap-1">
                <a
                  *ngFor="let part of message.parts"
                  [routerLink]="['/parts', part.id]"
                  (click)="onPartLinkClick()"
                  class="flex items-center gap-2.5 px-2 py-1.5 bg-[#FAF8F5] border border-[#C8C3B8] hover:border-[#141413] hover:bg-white transition">
                  <img [src]="part.image_url" alt="" class="w-10 h-10 shrink-0 object-cover border border-[#C8C3B8]" loading="lazy">
                  <div class="min-w-0 flex-1">
                    <div class="text-xs font-bold text-[#141413] truncate">{{ part.name }}</div>
                    <div class="font-mono text-[10px] text-[#52504A] truncate">OEM {{ part.oem_number }} · {{ part.brand }}</div>
                  </div>
                  <div class="text-right font-mono shrink-0 tabular-data">
                    <div class="text-xs font-bold text-[#141413]">\${{ part.final_price | number:'1.2-2' }}</div>
                    <div class="text-[10px] font-semibold" [ngClass]="part.stock > 0 ? 'text-[#146C32]' : 'text-[#C82020]'">
                      {{ part.stock > 0 ? part.stock + ' u.' : 'SIN STOCK' }}
                    </div>
                  </div>
                </a>
              </div>
            </div>
          </div>

          <!-- ERROR DE CONEXIÓN -->
          <div *ngIf="message.role === 'error'" role="alert" class="border border-[#C82020] border-l-4 bg-[#FDE8E8] px-3 py-2 text-xs text-[#141413]">
            <div class="font-mono font-bold text-[#9E1616] mb-0.5">FALLA DEL ASISTENTE</div>
            {{ message.content }}
          </div>
        </ng-container>
      </div>

      <!-- ENTRADA DE CONSULTA -->
      <form (ngSubmit)="send()" class="border-t-2 border-[#141413] bg-[#FAF8F5] p-3">
        <div class="flex items-end gap-2">
          <label for="chatbot-input" class="sr-only">Escribe tu consulta</label>
          <textarea
            #input
            id="chatbot-input"
            name="draft"
            rows="1"
            [(ngModel)]="draft"
            (input)="autosizeInput()"
            (keydown.enter)="onEnterKey($event)"
            [attr.maxlength]="maxInputLength"
            placeholder="Ej: pastillas de freno para Hilux 2020"
            class="flex-1 resize-none bg-white border border-[#141413] px-3 py-2 text-sm leading-5 focus:outline-none"></textarea>
          <button
            *ngIf="!streaming"
            type="submit"
            [disabled]="!draft.trim()"
            aria-label="Enviar consulta"
            class="h-[38px] w-10 shrink-0 bg-[#C82020] hover:bg-[#9E1616] disabled:bg-[#C8C3B8] text-white flex items-center justify-center transition">
            <i class="fa-solid fa-paper-plane" aria-hidden="true"></i>
          </button>
          <button
            *ngIf="streaming"
            type="button"
            (click)="stop()"
            aria-label="Detener la respuesta"
            class="h-[38px] w-10 shrink-0 bg-[#141413] hover:bg-[#2E2D2A] text-white flex items-center justify-center transition">
            <i class="fa-solid fa-stop" aria-hidden="true"></i>
          </button>
        </div>
        <p class="mt-1.5 font-mono text-[10px] text-[#52504A]">
          Respuestas generadas por IA local. Confirma el calce por OEM/VIN antes de comprar.
        </p>
      </form>
    </section>
  `
})
export class ChatbotComponent implements OnInit, OnDestroy {
  @ViewChild('scroller') private scroller?: ElementRef<HTMLDivElement>;
  @ViewChild('input') private input?: ElementRef<HTMLTextAreaElement>;
  @ViewChild('launcher') private launcher?: ElementRef<HTMLButtonElement>;

  panelOpen = false;
  streaming = false;
  draft = '';
  messages: ChatMessage[] = [];
  garage: GarageItem | null = null;
  suggestions: string[] = buildSuggestions(null);
  engineStatus: EngineStatus = 'checking';
  engineModel = '';
  readonly maxInputLength = MAX_INPUT_LENGTH;

  private compareBarVisible = false;
  /** Zona visible en móvil; null en escritorio. */
  private visibleArea: VisibleArea | null = null;
  private ownerId: number | null = null;
  private nextMessageId = 1;
  private abortController: AbortController | null = null;
  private readonly subscriptions = new Subscription();
  private readonly store = new ChatConversationStore(() => sessionStorage);
  private readonly visibleAreaTracker = new VisibleAreaTracker(window, (area) => (this.visibleArea = area));

  constructor(private api: ApiService, private chat: ChatService, private zone: NgZone) {}

  ngOnInit(): void {
    this.ownerId = this.api.currentUser?.id ?? null;
    this.messages = this.store.load(this.ownerId).map((stored) => this.createMessage(stored.role, stored.content, stored.parts));

    this.subscriptions.add(
      this.api.currentUser$
        .pipe(
          map((user) => user?.id ?? null),
          distinctUntilChanged(),
          skip(1)
        )
        .subscribe((userId) => this.onUserChanged(userId))
    );
    this.subscriptions.add(
      this.api.activeGarage$.subscribe((garage) => {
        this.garage = garage;
        this.suggestions = buildSuggestions(vehicleLabel(garage));
      })
    );
    this.subscriptions.add(
      combineLatest([this.api.compare$, this.api.compareModalOpen$]).subscribe(([items, modalOpen]) => {
        this.compareBarVisible = items.length > 0 && !modalOpen;
      })
    );
    this.visibleAreaTracker.start();
  }

  ngOnDestroy(): void {
    this.abortController?.abort();
    this.subscriptions.unsubscribe();
    this.visibleAreaTracker.stop();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.panelOpen) this.closePanel();
  }

  get statusLabel(): string {
    return ENGINE_STATUS_VIEW[this.engineStatus].label(this.engineModel);
  }

  get statusDotClass(): string {
    return ENGINE_STATUS_VIEW[this.engineStatus].dotClass;
  }

  get panelStyle(): StyleMap | null {
    return panelFrameStyle(this.visibleArea);
  }

  get launcherStyle(): StyleMap {
    return launcherPositionStyle(this.visibleArea, launcherBottomGap(this.compareBarVisible));
  }

  openPanel(): void {
    this.panelOpen = true;
    this.refreshStatus();
    this.scrollToBottom(true);
    setTimeout(() => this.input?.nativeElement.focus());
  }

  closePanel(): void {
    this.panelOpen = false;
    setTimeout(() => this.launcher?.nativeElement.focus());
  }

  onEnterKey(event: KeyboardEvent): void {
    if (event.shiftKey || event.isComposing) return;
    event.preventDefault();
    this.send();
  }

  autosizeInput(): void {
    const textarea = this.input?.nativeElement;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, TEXTAREA_MAX_HEIGHT_PX)}px`;
  }

  /** En móvil el panel tapa la página: se cierra para que se vea la ficha abierta. */
  onPartLinkClick(): void {
    if (this.visibleArea) this.closePanel();
  }

  trackById(_index: number, message: ChatMessage): number {
    return message.id;
  }

  stop(): void {
    this.abortController?.abort();
  }

  resetConversation(): void {
    this.abortController?.abort();
    this.messages = [];
    this.store.clear();
  }

  async send(text: string = this.draft): Promise<void> {
    const content = text.trim().slice(0, MAX_INPUT_LENGTH);
    if (!content || this.streaming) return;

    const { reply, history } = this.startExchange(content);
    await this.streamReply(reply, history);
    this.endExchange(reply);
  }

  // === Ciclo de una consulta ===

  private startExchange(content: string): { reply: ChatMessage; history: ChatTurn[] } {
    this.draft = '';
    setTimeout(() => this.autosizeInput());

    this.messages = [...this.messages, this.createMessage('user', content)];
    const history = buildHistory(this.messages, MAX_HISTORY);
    const reply: ChatMessage = { ...this.createMessage('assistant', ''), streaming: true };
    this.messages = [...this.messages, reply];
    this.streaming = true;
    this.scrollToBottom(true);
    return { reply, history };
  }

  private async streamReply(reply: ChatMessage, history: ChatTurn[]): Promise<void> {
    const abortController = new AbortController();
    this.abortController = abortController;
    try {
      await this.chat.streamChat(
        history,
        (event) => this.zone.run(() => this.applyStreamEvent(reply, event)),
        abortController.signal
      );
    } catch (error) {
      if (abortController.signal.aborted) return;
      this.showError(reply, error instanceof Error ? error.message : UNEXPECTED_ERROR_MESSAGE);
      this.refreshStatus();
    } finally {
      if (this.abortController === abortController) this.abortController = null;
    }
  }

  private endExchange(reply: ChatMessage): void {
    reply.streaming = false;
    this.messages = withoutEmptyReply(this.messages, reply);
    this.streaming = false;
    this.saveConversation();
    this.scrollToBottom();
  }

  private applyStreamEvent(reply: ChatMessage, event: ChatStreamEvent): void {
    switch (event.type) {
      case 'meta':
        reply.parts = event.parts;
        this.engineModel = event.model;
        this.engineStatus = 'online';
        break;
      case 'delta': {
        const stickToBottom = this.isNearBottom();
        reply.content += event.content;
        reply.html = renderChatMarkdown(reply.content);
        if (stickToBottom) this.scrollToBottom();
        break;
      }
      case 'error':
        this.showError(reply, event.message);
        break;
      case 'done':
        break;
      default: {
        const unhandled: never = event;
        return unhandled;
      }
    }
  }

  private showError(reply: ChatMessage, text: string): void {
    this.messages = insertAfter(this.messages, reply, this.createMessage('error', text));
  }

  private refreshStatus(): void {
    this.engineStatus = 'checking';
    this.chat.getStatus().subscribe({
      next: (status: ChatStatus) => {
        this.engineModel = status.model;
        this.engineStatus = toEngineStatus(status);
      },
      error: () => (this.engineStatus = 'offline')
    });
  }

  private createMessage(role: ChatMessageRole, content: string, parts: ChatPartReference[] = []): ChatMessage {
    return {
      id: this.nextMessageId++,
      role,
      content,
      html: role === 'assistant' ? renderChatMarkdown(content) : '',
      parts,
      streaming: false
    };
  }

  // === Desplazamiento ===

  private isNearBottom(): boolean {
    const element = this.scroller?.nativeElement;
    if (!element) return true;
    return element.scrollHeight - element.scrollTop - element.clientHeight < STICK_TO_BOTTOM_THRESHOLD_PX;
  }

  private scrollToBottom(force = false): void {
    if (!force && !this.isNearBottom()) return;
    requestAnimationFrame(() => {
      const element = this.scroller?.nativeElement;
      if (element) element.scrollTop = element.scrollHeight;
    });
  }

  // === Sesión ===

  private onUserChanged(userId: number | null): void {
    this.ownerId = userId;
    this.resetConversation();
  }

  private saveConversation(): void {
    const turns = this.messages.filter(isConversationTurn).map(({ role, content, parts }) => ({ role, content, parts }));
    this.store.save(this.ownerId, turns);
  }
}
