/**
 * Posición del widget en móvil. Un elemento `fixed` se ubica respecto del layout viewport, que en
 * móvil puede ser más grande que la pantalla (si la página desborda) o quedar en parte bajo el teclado.
 * Por eso, en móvil, lanzador y panel se anclan a la zona realmente visible (visual viewport).
 */

export const MOBILE_QUERY = '(max-width: 639px)';

const SIDE_GAP_PX = 16;
const BOTTOM_GAP_PX = 16;
/** Alto que ocupa la barra flotante de cotejo de app.component (bottom-4 + su altura). */
const COMPARE_BAR_CLEARANCE_PX = 80;

/** Zona visible, en coordenadas del layout viewport que usa `position: fixed`. */
export interface VisibleArea {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface ViewportMetrics {
  offsetLeft: number;
  offsetTop: number;
  width: number;
  height: number;
}

type TrackedViewport = ViewportMetrics & Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;

interface ViewportHost {
  visualViewport: TrackedViewport | null;
  matchMedia(query: string): { matches: boolean };
}

export type StyleMap = Record<string, string>;

const px = (value: number): string => `${value}px`;

/** La zona visible en móvil, o null en escritorio (donde bastan las clases de Tailwind). */
export function readVisibleArea(viewport: ViewportMetrics | null, isMobile: boolean): VisibleArea | null {
  if (!viewport || !isMobile) return null;
  return {
    left: Math.round(viewport.offsetLeft),
    top: Math.round(viewport.offsetTop),
    width: Math.round(viewport.width),
    height: Math.round(viewport.height)
  };
}

export function panelFrameStyle(area: VisibleArea | null): StyleMap | null {
  if (!area) return null;
  return { left: px(area.left), top: px(area.top), width: px(area.width), height: px(area.height), right: 'auto', bottom: 'auto' };
}

export function launcherBottomGap(compareBarVisible: boolean): number {
  return BOTTOM_GAP_PX + (compareBarVisible ? COMPARE_BAR_CLEARANCE_PX : 0);
}

/** En móvil ancla la esquina inferior derecha del lanzador a la zona visible, sin depender de su tamaño. */
export function launcherPositionStyle(area: VisibleArea | null, bottomGapPx: number): StyleMap {
  if (!area) return { right: px(SIDE_GAP_PX), bottom: px(bottomGapPx) };
  return {
    left: px(area.left + area.width - SIDE_GAP_PX),
    top: px(area.top + area.height - bottomGapPx),
    right: 'auto',
    bottom: 'auto',
    transform: 'translate(-100%, -100%)'
  };
}

/** Informa la zona visible al iniciar y cada vez que el visual viewport cambia o se desplaza. */
export class VisibleAreaTracker {
  private readonly host: ViewportHost;
  private readonly onChange: (area: VisibleArea | null) => void;
  private readonly sync = (): void => {
    this.onChange(readVisibleArea(this.host.visualViewport, this.host.matchMedia(MOBILE_QUERY).matches));
  };

  constructor(host: ViewportHost, onChange: (area: VisibleArea | null) => void) {
    this.host = host;
    this.onChange = onChange;
  }

  start(): void {
    this.sync();
    this.host.visualViewport?.addEventListener('resize', this.sync);
    this.host.visualViewport?.addEventListener('scroll', this.sync);
  }

  stop(): void {
    this.host.visualViewport?.removeEventListener('resize', this.sync);
    this.host.visualViewport?.removeEventListener('scroll', this.sync);
  }
}
