import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService, User, Part, GarageItem, CartItem, ToastMessage } from './services/api.service';
import { ChatbotComponent } from './components/chatbot/chatbot.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, ChatbotComponent],
  template: `
    <!-- LÍNEA DE CALIBRACIÓN TÉCNICA -->
    <div class="hazard-stripe no-print"></div>

    <!-- BARRA DE ESPECIFICACIÓN DE SISTEMA (ESTILO MICROFICHA OEM) -->
    <div class="bg-[#141413] text-[#C8C3B8] border-b border-[#2E2D2A] text-[11px] font-mono no-print">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 h-8 flex items-center justify-between">
        <div class="flex items-center gap-4">
          <span class="text-white font-semibold tracking-wider">SYS // AUTOPARTS-MVC-4.2</span>
          <span class="hidden sm:inline text-[#78756D]">|</span>
          <span class="hidden sm:inline">CATÁLOGO DE DESPIECE &amp; COMPATIBILIDAD POR CHASIS (VIN)</span>
        </div>
        <div class="flex items-center gap-4">
          <span *ngIf="currentUser" class="text-[#FAF8F5]">
            OPERADOR: <strong>{{ currentUser.email }}</strong> [{{ getRoleLabel(currentUser.role) }}]
          </span>
          <span *ngIf="!currentUser" class="text-[#9A968C]">MODO CONSULTA PÚBLICA</span>
        </div>
      </div>
    </div>

    <!-- CABECERA ESTRUCTURAL DE TALLER -->
    <header class="bg-[#141413] text-[#FAF8F5] sticky top-0 z-40 border-b-2 border-[#C82020] no-print">
      <div class="max-w-7xl mx-auto px-4 sm:px-6">
        <div class="flex items-stretch justify-between min-h-[64px]">

          <!-- MARCA / PLACA IDENTIFICADORA -->
          <a routerLink="/catalog"
             aria-label="Ir al catálogo técnico principal"
             class="flex items-center gap-3.5 pr-6 border-r border-[#2E2D2A] py-3 group">
            <div class="w-10 h-10 bg-[#C82020] text-white flex items-center justify-center font-mono font-bold text-lg border border-white/20">
              AP
            </div>
            <div>
              <div class="flex items-baseline gap-2">
                <span class="font-display text-xl font-bold tracking-tight text-white">AUTOPARTS</span>
                <span class="font-mono text-[10px] px-1.5 py-0.5 bg-[#2E2D2A] text-[#FAF8F5] border border-[#52504A]">
                  OEM/AFTERMARKET
                </span>
              </div>
              <p class="font-mono text-[10px] text-[#9A968C] tracking-wider">ÍNDICE TÉCNICO DE REPUESTOS</p>
            </div>
          </a>

          <!-- NAVEGACIÓN DE MÓDULOS (SIN PÍLDORAS REDONDEADAS) -->
          <nav aria-label="Navegación principal" class="hidden md:flex items-stretch">
            <a routerLink="/catalog"
               routerLinkActive="bg-[#1F1E1C] text-white border-b-2 border-[#C82020]"
               class="px-5 flex items-center gap-2 text-xs font-semibold tracking-wide text-[#C8C3B8] hover:text-white hover:bg-[#1F1E1C] border-r border-[#2E2D2A] transition">
              <i class="fa-solid fa-book-open text-[#C82020]" aria-hidden="true"></i>
              <span>Catálogo de Piezas</span>
            </a>

            <a *ngIf="currentUser?.role === 'BUYER' || currentUser?.role === 'ADMIN'"
               routerLink="/buyer"
               routerLinkActive="bg-[#1F1E1C] text-white border-b-2 border-[#C82020]"
               class="px-5 flex items-center gap-2 text-xs font-semibold tracking-wide text-[#C8C3B8] hover:text-white hover:bg-[#1F1E1C] border-r border-[#2E2D2A] transition">
              <i class="fa-solid fa-car-rear text-[#C82020]" aria-hidden="true"></i>
              <span>Garaje y Pedidos</span>
            </a>

            <a *ngIf="currentUser?.role === 'SELLER' || currentUser?.role === 'ADMIN'"
               routerLink="/seller"
               routerLinkActive="bg-[#1F1E1C] text-white border-b-2 border-[#C82020]"
               class="px-5 flex items-center gap-2 text-xs font-semibold tracking-wide text-[#C8C3B8] hover:text-white hover:bg-[#1F1E1C] border-r border-[#2E2D2A] transition">
              <i class="fa-solid fa-boxes-packing text-[#C82020]" aria-hidden="true"></i>
              <span>Operaciones Vendedor</span>
            </a>

            <a *ngIf="currentUser?.role === 'ADMIN'"
               routerLink="/admin"
               routerLinkActive="bg-[#1F1E1C] text-white border-b-2 border-[#C82020]"
               class="px-5 flex items-center gap-2 text-xs font-semibold tracking-wide text-[#C8C3B8] hover:text-white hover:bg-[#1F1E1C] border-r border-[#2E2D2A] transition">
              <i class="fa-solid fa-terminal text-[#C82020]" aria-hidden="true"></i>
              <span>Gobernanza Admin</span>
            </a>
          </nav>

          <!-- HERRAMIENTAS DE TALLER DERECHA -->
          <div class="flex items-center gap-2 py-2 pl-4">
            <!-- Placa de Chasis Activo (Solo Comprador) -->
            <button
              *ngIf="currentUser?.role === 'BUYER'"
              type="button"
              (click)="goToGarage()"
              class="hidden lg:flex items-center gap-2.5 px-3 py-1.5 bg-[#1F1E1C] border text-left transition"
              [ngClass]="activeGarage ? 'border-[#146C32] text-[#FAF8F5]' : 'border-[#3D3B37] text-[#C8C3B8] hover:border-[#78756D]'">
              <span class="w-2 h-2" [ngClass]="activeGarage ? 'bg-[#22C55E]' : 'bg-[#78756D]'"></span>
              <div class="font-mono leading-tight">
                <div class="text-[9px] text-[#9A968C]">CHASIS EN GARAJE</div>
                <div class="text-[11px] font-semibold truncate max-w-[155px]" *ngIf="activeGarage">
                  {{ activeGarage.make }} {{ activeGarage.model }}
                </div>
                <div class="text-[11px] text-[#9A968C]" *ngIf="!activeGarage">Seleccionar vehículo</div>
              </div>
            </button>

            <!-- Banco de Comparación Técnica -->
            <button
              type="button"
              (click)="openCompareModal()"
              aria-label="Abrir banco de comparación técnica"
              class="relative px-3 py-2 bg-[#1F1E1C] hover:bg-[#2E2D2A] text-[#FAF8F5] border border-[#3D3B37] text-xs font-mono flex items-center gap-1.5 transition">
              <i class="fa-solid fa-ruler-combined text-[#C82020]" aria-hidden="true"></i>
              <span class="hidden xl:inline">Cotejar</span>
              <span class="px-1.5 py-0.5 bg-[#2E2D2A] text-white text-[10px] font-bold">
                {{ compareItems.length }}/3
              </span>
            </button>

            <!-- Orden de Pedido / Carrito -->
            <button
              type="button"
              (click)="goToCart()"
              aria-label="Ver orden de compra actual"
              class="flex items-center gap-2 px-3.5 py-2 bg-[#C82020] hover:bg-[#9E1616] text-white font-semibold text-xs transition border border-white/15">
              <i class="fa-solid fa-clipboard-list" aria-hidden="true"></i>
              <span class="hidden sm:inline">Pedido</span>
              <span class="px-1.5 py-0.5 bg-[#141413] text-white font-mono text-[11px] font-bold">
                {{ getTotalCartCount() }}
              </span>
            </button>

            <!-- Sesión / Login -->
            <ng-container *ngIf="currentUser; else loginLink">
              <button
                type="button"
                (click)="logout()"
                aria-label="Cerrar sesión activa"
                class="px-3 py-2 bg-[#1F1E1C] hover:bg-[#C82020] text-[#FAF8F5] border border-[#3D3B37] text-xs font-semibold transition flex items-center gap-1.5">
                <i class="fa-solid fa-power-off" aria-hidden="true"></i>
                <span class="hidden sm:inline">Salir</span>
              </button>
            </ng-container>

            <ng-template #loginLink>
              <a routerLink="/login"
                 class="px-3.5 py-2 bg-[#FAF8F5] hover:bg-[#E6E2D8] text-[#141413] text-xs font-bold transition flex items-center gap-1.5">
                <i class="fa-solid fa-key text-[#C82020]" aria-hidden="true"></i>
                <span>Acceder</span>
              </a>
            </ng-template>
          </div>
        </div>

        <!-- NAVEGACIÓN MÓVIL -->
        <div class="flex md:hidden items-center justify-around border-t border-[#2E2D2A] py-2.5 text-xs font-semibold">
          <a routerLink="/catalog" routerLinkActive="text-[#C82020]" class="flex items-center gap-1.5 text-[#C8C3B8]">
            <i class="fa-solid fa-book-open"></i>
            <span>Catálogo</span>
          </a>
          <a *ngIf="currentUser?.role === 'BUYER' || currentUser?.role === 'ADMIN'"
             routerLink="/buyer" routerLinkActive="text-[#C82020]" class="flex items-center gap-1.5 text-[#C8C3B8]">
            <i class="fa-solid fa-car-rear"></i>
            <span>Comprador</span>
          </a>
          <a *ngIf="currentUser?.role === 'SELLER' || currentUser?.role === 'ADMIN'"
             routerLink="/seller" routerLinkActive="text-[#C82020]" class="flex items-center gap-1.5 text-[#C8C3B8]">
            <i class="fa-solid fa-boxes-packing"></i>
            <span>Vendedor</span>
          </a>
          <a *ngIf="currentUser?.role === 'ADMIN'"
             routerLink="/admin" routerLinkActive="text-[#C82020]" class="flex items-center gap-1.5 text-[#C8C3B8]">
            <i class="fa-solid fa-terminal"></i>
            <span>Admin</span>
          </a>
          <a *ngIf="!currentUser"
             routerLink="/login" routerLinkActive="text-[#C82020]" class="flex items-center gap-1.5 text-[#C8C3B8]">
            <i class="fa-solid fa-key"></i>
            <span>Acceso</span>
          </a>
        </div>
      </div>
    </header>

    <!-- CONTENIDO PRINCIPAL -->
    <main class="flex-1">
      <router-outlet></router-outlet>
    </main>

    <!-- BARRA INFERIOR DE COTEJO TÉCNICO -->
    <div *ngIf="compareItems.length > 0 && !compareModalOpen"
         class="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 bg-[#141413] text-[#FAF8F5] border-2 border-[#C82020] shadow-2xl px-4 py-3 flex items-center gap-4 max-w-2xl w-[94%] no-print animate-fade-in">
      <div class="flex items-center gap-3">
        <span class="font-mono text-xs bg-[#C82020] text-white px-2 py-1 font-bold">
          {{ compareItems.length }}/3
        </span>
        <div>
          <div class="text-xs font-bold tracking-wide">BANCO DE COTEJO DE ESPECIFICACIONES</div>
          <div class="font-mono text-[11px] text-[#C8C3B8] truncate max-w-[230px] sm:max-w-xs">
            <span *ngFor="let item of compareItems; let last = last">{{ item.oem_number }}<span *ngIf="!last"> // </span></span>
          </div>
        </div>
      </div>
      <div class="ml-auto flex items-center gap-2">
        <button type="button" (click)="clearCompare()" class="text-xs text-[#C8C3B8] hover:text-white px-2 py-1 font-mono">
          Vaciar
        </button>
        <button type="button" (click)="openCompareModal()"
                class="px-3.5 py-1.5 bg-[#FAF8F5] hover:bg-[#E6E2D8] text-[#141413] font-bold text-xs transition">
          Abrir Tabla Comparativa
        </button>
      </div>
    </div>

    <!-- MODAL GLOBAL: TABLA DE COTEJO DE ESPECIFICACIONES OEM -->
    <div *ngIf="compareModalOpen"
         role="dialog"
         aria-modal="true"
         aria-labelledby="compare-modal-title"
         class="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 no-print">
      <div class="bg-[#FAF8F5] border-2 border-[#141413] shadow-[8px_8px_0px_#141413] max-w-6xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-fade-in">
        <div class="bg-[#141413] text-[#FAF8F5] px-6 py-4 flex items-center justify-between border-b border-[#2E2D2A]">
          <div>
            <div class="font-mono text-[10px] text-[#C82020] font-bold">HOJA DE COTEJO TÉCNICO // PARÁMETROS LADO A LADO</div>
            <h3 id="compare-modal-title" class="font-display text-lg font-bold">Comparación de Repuestos Seleccionados</h3>
          </div>
          <div class="flex items-center gap-2">
            <button *ngIf="compareItems.length > 0" type="button" (click)="clearCompare()"
                    class="px-3 py-1.5 bg-[#2E2D2A] hover:bg-[#3D3B37] text-white text-xs font-mono">
              Limpiar Tabla
            </button>
            <button type="button" (click)="closeCompareModal()" aria-label="Cerrar comparador"
                    class="w-8 h-8 bg-[#2E2D2A] hover:bg-[#C82020] text-white flex items-center justify-center">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>

        <div class="p-6 overflow-auto flex-1">
          <div *ngIf="compareItems.length === 0" class="text-center py-12 border border-dashed border-[#78756D]">
            <p class="font-display text-base font-bold text-[#141413]">Sin piezas en la mesa de cotejo</p>
            <p class="text-xs text-[#52504A] mt-1">Selecciona hasta 3 fichas en el catálogo usando el botón de regla técnica.</p>
          </div>

          <div *ngIf="compareItems.length > 0" class="overflow-x-auto">
            <table class="w-full text-left border-collapse border border-[#141413]">
              <thead>
                <tr>
                  <th class="p-3 bg-[#E6E2D8] border border-[#141413] w-44 font-mono text-xs font-bold text-[#141413]">
                    PARÁMETRO
                  </th>
                  <th *ngFor="let p of compareItems" class="p-4 bg-[#FAF8F5] border border-[#141413] min-w-[240px] align-top">
                    <div class="flex justify-between items-start gap-2 mb-2">
                      <span class="px-2 py-0.5 font-mono text-[10px] font-bold border border-[#141413]"
                            [ngClass]="{
                              'bg-[#1B365D] text-white': p.condition_type === 'NEW_OEM',
                              'bg-[#E6E2D8] text-[#141413]': p.condition_type === 'NEW_AFTERMARKET',
                              'bg-[#52504A] text-white': p.condition_type === 'USED'
                            }">
                        {{ getConditionLabel(p.condition_type) }}
                      </span>
                      <button type="button" (click)="api.toggleCompare(p)" class="text-[#52504A] hover:text-[#C82020] text-xs" title="Retirar pieza">
                        <i class="fa-solid fa-trash-can"></i>
                      </button>
                    </div>
                    <img [src]="p.image_url" [alt]="p.name" class="w-full h-32 object-cover border border-[#C8C3B8] mb-3">
                    <a [routerLink]="['/parts', p.id]" (click)="closeCompareModal()"
                       class="font-display text-sm font-bold text-[#141413] hover:text-[#C82020] line-clamp-2 block">
                      {{ p.name }}
                    </a>
                  </th>
                </tr>
              </thead>
              <tbody class="text-xs">
                <tr>
                  <td class="p-3 border border-[#C8C3B8] font-mono font-bold bg-[#E6E2D8]">VALOR UNITARIO</td>
                  <td *ngFor="let p of compareItems" class="p-3 border border-[#C8C3B8] font-mono">
                    <span class="text-base font-bold text-[#141413]">\${{ api.getDiscountedPrice(p) | number:'1.2-2' }}</span>
                    <span *ngIf="p.discount_percent > 0" class="ml-2 line-through text-[#78756D]">\${{ p.price | number:'1.2-2' }}</span>
                  </td>
                </tr>
                <tr>
                  <td class="p-3 border border-[#C8C3B8] font-mono font-bold bg-[#E6E2D8]">NÚMERO OEM</td>
                  <td *ngFor="let p of compareItems" class="p-3 border border-[#C8C3B8] font-mono font-bold text-[#141413]">
                    {{ p.oem_number }}
                  </td>
                </tr>
                <tr>
                  <td class="p-3 border border-[#C8C3B8] font-mono font-bold bg-[#E6E2D8]">SKU INTERNO</td>
                  <td *ngFor="let p of compareItems" class="p-3 border border-[#C8C3B8] font-mono text-[#52504A]">
                    {{ p.sku }}
                  </td>
                </tr>
                <tr>
                  <td class="p-3 border border-[#C8C3B8] font-mono font-bold bg-[#E6E2D8]">FABRICANTE</td>
                  <td *ngFor="let p of compareItems" class="p-3 border border-[#C8C3B8] font-bold">
                    {{ p.brand }}
                  </td>
                </tr>
                <tr>
                  <td class="p-3 border border-[#C8C3B8] font-mono font-bold bg-[#E6E2D8]">GARANTÍA</td>
                  <td *ngFor="let p of compareItems" class="p-3 border border-[#C8C3B8] font-mono text-[#146C32] font-bold">
                    {{ p.warranty_months }} MESES
                  </td>
                </tr>
                <tr>
                  <td class="p-3 border border-[#C8C3B8] font-mono font-bold bg-[#E6E2D8]">EXISTENCIA</td>
                  <td *ngFor="let p of compareItems" class="p-3 border border-[#C8C3B8] font-mono font-bold">
                    {{ p.stock }} UNIDADES
                  </td>
                </tr>
                <tr>
                  <td class="p-3 border border-[#C8C3B8] font-mono font-bold bg-[#E6E2D8]">MASA / COTAS</td>
                  <td *ngFor="let p of compareItems" class="p-3 border border-[#C8C3B8] font-mono text-[#52504A]">
                    {{ p.weight_kg }} kg // {{ p.dimensions }}
                  </td>
                </tr>
                <tr>
                  <td class="p-3 border border-[#C8C3B8] font-mono font-bold bg-[#E6E2D8]">PROVEEDOR</td>
                  <td *ngFor="let p of compareItems" class="p-3 border border-[#C8C3B8]">
                    <div class="font-bold text-[#141413]">{{ p.shop_name || p.seller_name }}</div>
                    <span *ngIf="p.verified_seller" class="font-mono text-[10px] text-[#146C32] font-bold">
                      [PROVEEDOR HOMOLOGADO]
                    </span>
                  </td>
                </tr>
                <tr>
                  <td class="p-3 border border-[#C8C3B8] font-mono font-bold bg-[#E6E2D8]">ORDEN</td>
                  <td *ngFor="let p of compareItems" class="p-3 border border-[#C8C3B8]">
                    <button type="button"
                            (click)="api.addToCart(p, 1); closeCompareModal()"
                            [disabled]="p.stock <= 0"
                            class="w-full py-2 px-3 bg-[#C82020] hover:bg-[#9E1616] disabled:bg-[#C8C3B8] text-white font-bold text-xs transition">
                      Añadir al Pedido
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- ASISTENTE TÉCNICO CON IA LOCAL (OLLAMA) -->
    <app-chatbot></app-chatbot>

    <!-- AVISOS DE SISTEMA (TOASTS) -->
    <div aria-live="polite" class="fixed top-20 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print">
      <div *ngFor="let t of toasts"
           class="pointer-events-auto bg-[#141413] text-[#FAF8F5] border-l-4 border border-[#3D3B37] shadow-xl p-3.5 flex items-start gap-3 animate-fade-in"
           [ngClass]="{
             'border-l-[#22C55E]': t.type === 'success',
             'border-l-[#C82020]': t.type === 'error',
             'border-l-[#F59E0B]': t.type === 'warning',
             'border-l-[#3B82F6]': t.type === 'info'
           }">
        <div class="flex-1 text-xs">
          <div class="font-mono font-bold uppercase tracking-wider text-white">{{ t.title }}</div>
          <div class="text-[#C8C3B8] mt-0.5">{{ t.message }}</div>
        </div>
        <button type="button" (click)="api.removeToast(t.id)" aria-label="Cerrar notificación" class="text-[#9A968C] hover:text-white text-xs">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>
    </div>

    <!-- PIE DE PÁGINA TÉCNICO -->
    <footer class="bg-[#141413] text-[#9A968C] border-t-2 border-[#141413] py-6 mt-12 no-print font-mono text-xs">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <span class="px-2 py-0.5 bg-[#C82020] text-white font-bold">AP</span>
          <span class="text-[#FAF8F5] font-bold">AUTOPARTS // SISTEMA DE COMERCIO Y COMPATIBILIDAD AUTOMOTRIZ</span>
        </div>
        <div class="flex items-center gap-6 text-[11px]">
          <span>ARQUITECTURA: ANGULAR + EXPRESS MVC + MARIADB</span>
          <span>NORMA OEM / FITMENT VIN</span>
        </div>
      </div>
    </footer>
  `
})
export class AppComponent implements OnInit {
  currentUser: User | null = null;
  activeGarage: GarageItem | null = null;
  cartItems: CartItem[] = [];
  compareItems: Part[] = [];
  toasts: ToastMessage[] = [];
  compareModalOpen = false;

  constructor(public api: ApiService, private router: Router) {}

  ngOnInit(): void {
    this.api.currentUser$.subscribe(u => (this.currentUser = u));
    this.api.activeGarage$.subscribe(g => (this.activeGarage = g));
    this.api.cart$.subscribe(c => (this.cartItems = c));
    this.api.compare$.subscribe(cmp => (this.compareItems = cmp));
    this.api.toasts$.subscribe(t => (this.toasts = t));
    this.api.compareModalOpen$.subscribe(open => (this.compareModalOpen = open));

    this.api.authModalOpen$.subscribe(open => {
      if (open) {
        this.api.setAuthModalOpen(false);
        this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
      }
    });

    if (this.api.currentUser?.role === 'BUYER') {
      this.api.loadBuyerContext();
    }
  }

  logout(): void {
    this.api.logout();
    this.api.showToast('Sesión Finalizada', 'Se cerró la sesión del operador.', 'info');
    this.router.navigate(['/login']);
  }

  getTotalCartCount(): number {
    return this.cartItems.reduce((acc, item) => acc + item.quantity, 0);
  }

  goToCart(): void {
    if (!this.currentUser) {
      this.router.navigate(['/login'], { queryParams: { returnUrl: '/buyer?tab=cart' } });
      return;
    }
    this.router.navigate(['/buyer'], { queryParams: { tab: 'cart' } });
  }

  goToGarage(): void {
    this.router.navigate(['/buyer'], { queryParams: { tab: 'garage' } });
  }

  openCompareModal(): void {
    this.api.setCompareModalOpen(true);
  }

  closeCompareModal(): void {
    this.api.setCompareModalOpen(false);
  }

  clearCompare(): void {
    this.api.clearCompare();
  }

  getRoleLabel(role: string): string {
    switch (role) {
      case 'BUYER': return 'COMPRADOR';
      case 'SELLER': return 'VENDEDOR';
      case 'ADMIN': return 'ADMIN';
      default: return role;
    }
  }

  getConditionLabel(cond: string): string {
    switch (cond) {
      case 'NEW_OEM': return 'OEM GENUINO';
      case 'NEW_AFTERMARKET': return 'HOMOLOGADO';
      case 'USED': return 'RECUPERADO';
      default: return cond;
    }
  }
}
