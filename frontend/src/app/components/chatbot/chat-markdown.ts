/**
 * Render mínimo de markdown para las respuestas del asistente. Escapa todo el HTML primero
 * y solo después agrega etiquetas propias, así el texto del modelo nunca inyecta marcado.
 */

type ListTag = 'ul' | 'ol';

type MarkdownLine =
  | { kind: 'blank' }
  | { kind: 'item'; tag: ListTag; text: string }
  | { kind: 'heading'; text: string }
  | { kind: 'text'; text: string };

const BULLET = /^[-*•]\s+(.*)$/;
const NUMBERED = /^\d+[.)]\s+(.*)$/;
const HEADING = /^#{1,6}\s+(.*)$/;
const INLINE_CODE = /`([^`]+)`/g;
const BOLD = /\*\*([^*]+)\*\*/g;
/** `*texto*` precedido de inicio, espacio o paréntesis y seguido de fin, espacio o puntuación. */
const ITALIC = /(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s.,;:!?)]|$)/g;

const escapeHtml = (text: string): string =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const renderInline = (text: string): string =>
  escapeHtml(text)
    .replace(INLINE_CODE, '<code>$1</code>')
    .replace(BOLD, '<strong>$1</strong>')
    .replace(ITALIC, '$1<em>$2</em>');

const classifyLine = (rawLine: string): MarkdownLine => {
  const line = rawLine.trim();
  if (!line) return { kind: 'blank' };

  const bullet = BULLET.exec(line);
  if (bullet) return { kind: 'item', tag: 'ul', text: bullet[1] };

  const numbered = NUMBERED.exec(line);
  if (numbered) return { kind: 'item', tag: 'ol', text: numbered[1] };

  const heading = HEADING.exec(line);
  if (heading) return { kind: 'heading', text: heading[1] };

  return { kind: 'text', text: line };
};

/** Acumula bloques HTML: agrupa líneas seguidas en párrafos y viñetas seguidas en listas. */
class BlockBuilder {
  private readonly blocks: string[] = [];
  private paragraph: string[] = [];
  private list: { tag: ListTag; items: string[] } | null = null;

  addBlank(): void {
    this.closeParagraph();
    this.closeList();
  }

  addItem(tag: ListTag, text: string): void {
    this.closeParagraph();
    if (this.list?.tag !== tag) this.closeList();
    this.list = this.list ?? { tag, items: [] };
    this.list.items.push(text);
  }

  addHeading(text: string): void {
    this.addBlank();
    this.blocks.push(`<p><strong>${renderInline(text)}</strong></p>`);
  }

  addText(text: string): void {
    this.closeList();
    this.paragraph.push(text);
  }

  html(): string {
    this.addBlank();
    return this.blocks.join('');
  }

  private closeParagraph(): void {
    if (this.paragraph.length) this.blocks.push(`<p>${this.paragraph.map(renderInline).join('<br>')}</p>`);
    this.paragraph = [];
  }

  private closeList(): void {
    if (this.list) {
      const items = this.list.items.map((item) => `<li>${renderInline(item)}</li>`).join('');
      this.blocks.push(`<${this.list.tag}>${items}</${this.list.tag}>`);
    }
    this.list = null;
  }
}

export function renderChatMarkdown(text: string): string {
  const builder = new BlockBuilder();

  for (const rawLine of text.split('\n')) {
    const line = classifyLine(rawLine);
    switch (line.kind) {
      case 'blank':
        builder.addBlank();
        break;
      case 'item':
        builder.addItem(line.tag, line.text);
        break;
      case 'heading':
        builder.addHeading(line.text);
        break;
      case 'text':
        builder.addText(line.text);
        break;
    }
  }

  return builder.html();
}
