import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService, CartItem, GarageItem, Vehicle, Part, User } from '../../services/api.service';

@Component({
  selector: 'app-buyer-panel',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <!-- ENCABEZADO TÉCNICO DE CONSOLA DEL COMPRADOR -->
    <section class="industrial-grid-bg text-[#FAF8F5] border-b-2 border-[#141413] py-6 px-4 sm:px-6 no-print">
      <div class="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div class="font-mono text-[11px] font-bold text-[#C82020] uppercase">
            ESTACIÓN DE CLIENTE // ADQUISICIÓN DE COMPONENTES
          </div>
          <h1 class="font-display text-2xl font-bold tracking-tight text-white">
            Consola de Garaje, Adquisiciones y Garantías
          </h1>
          <p class="font-mono text-xs text-[#C8C3B8] mt-0.5">
            OPERADOR: <strong class="text-white">{{ currentUser?.name || 'Invitado' }}</strong>
            &bull; RUT/ID: {{ currentUser?.tax_id || 'N/A' }}
          </p>
        </div>

        <!-- Placa del Vehículo Activo en Garaje -->
        <div *ngIf="activeGarage" class="bg-[#1A1918] border border-[#52504A] px-4 py-2.5 flex items-center gap-3 font-mono text-xs">
          <div class="w-8 h-8 bg-[#146C32] text-white flex items-center justify-center font-bold">
            VIN
          </div>
          <div>
            <div class="text-[10px] text-[#9A968C]">CHASIS ACTIVO EN GARAJE</div>
            <div class="font-bold text-white">{{ activeGarage.make }} {{ activeGarage.model }} ({{ activeGarage.year_from }}-{{ activeGarage.year_to }})</div>
            <div class="text-[10px] text-[#22C55E]" *ngIf="activeGarage.vin">VIN: {{ activeGarage.vin }}</div>
          </div>
        </div>
      </div>
    </section>

    <!-- BARRA DE MÓDULOS DEL COMPRADOR (SIN NUMERACIÓN ARTIFICIAL) -->
    <div class="bg-[#E6E2D8] border-b border-[#141413] no-print">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 flex items-stretch overflow-x-auto font-mono text-xs font-bold">
        <button type="button"
                (click)="activeTab = 'garage'"
                class="px-5 py-3.5 border-r border-[#C8C3B8] whitespace-nowrap transition flex items-center gap-2"
                [ngClass]="activeTab === 'garage' ? 'bg-[#141413] text-white' : 'text-[#141413] hover:bg-[#FAF8F5]'">
          <i class="fa-solid fa-car-side" aria-hidden="true"></i>
          <span>MI GARAJE ({{ garageList.length }})</span>
        </button>

        <button type="button"
                (click)="activeTab = 'cart'"
                class="px-5 py-3.5 border-r border-[#C8C3B8] whitespace-nowrap transition flex items-center gap-2"
                [ngClass]="activeTab === 'cart' ? 'bg-[#C82020] text-white' : 'text-[#141413] hover:bg-[#FAF8F5]'">
          <i class="fa-solid fa-clipboard-list" aria-hidden="true"></i>
          <span>ORDEN DE PEDIDO & PAGO ({{ getCartCount() }})</span>
        </button>

        <button type="button"
                (click)="activeTab = 'orders'"
                class="px-5 py-3.5 border-r border-[#C8C3B8] whitespace-nowrap transition flex items-center gap-2"
                [ngClass]="activeTab === 'orders' ? 'bg-[#141413] text-white' : 'text-[#141413] hover:bg-[#FAF8F5]'">
          <i class="fa-solid fa-truck-fast" aria-hidden="true"></i>
          <span>PEDIDOS & DESPACHOS ({{ orders.length }})</span>
        </button>

        <button type="button"
                (click)="activeTab = 'disputes'"
                class="px-5 py-3.5 border-r border-[#C8C3B8] whitespace-nowrap transition flex items-center gap-2"
                [ngClass]="activeTab === 'disputes' ? 'bg-[#141413] text-white' : 'text-[#141413] hover:bg-[#FAF8F5]'">
          <i class="fa-solid fa-shield-halved" aria-hidden="true"></i>
          <span>GARANTÍAS & RECLAMOS ({{ disputes.length }})</span>
        </button>

        <button type="button"
                (click)="activeTab = 'favorites'"
                class="px-5 py-3.5 border-r border-[#C8C3B8] whitespace-nowrap transition flex items-center gap-2"
                [ngClass]="activeTab === 'favorites' ? 'bg-[#141413] text-white' : 'text-[#141413] hover:bg-[#FAF8F5]'">
          <i class="fa-solid fa-bookmark" aria-hidden="true"></i>
          <span>GUARDADOS ({{ favorites.length }})</span>
        </button>

        <button type="button"
                (click)="activeTab = 'addresses'"
                class="px-5 py-3.5 border-r border-[#C8C3B8] whitespace-nowrap transition flex items-center gap-2"
                [ngClass]="activeTab === 'addresses' ? 'bg-[#141413] text-white' : 'text-[#141413] hover:bg-[#FAF8F5]'">
          <i class="fa-solid fa-address-book" aria-hidden="true"></i>
          <span>DESTINOS & PERFIL</span>
        </button>
      </div>
    </div>

    <div class="max-w-7xl mx-auto px-4 sm:px-6 py-8 no-print">

      <!-- ==================================================== -->
      <!-- MÓDULO: MI GARAJE (PLACAS DE CHASIS / VIN)           -->
      <!-- ==================================================== -->
      <div *ngIf="activeTab === 'garage'" class="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
        <div class="lg:col-span-5">
          <div class="tech-sheet">
            <div class="px-5 py-3 bg-[#141413] text-white font-mono text-xs font-bold">
              REGISTRAR UNIDAD EN GARAJE
            </div>
            <form (ngSubmit)="submitAddGarage()" class="p-5 space-y-4">
              <div>
                <label for="garage-veh-select" class="block font-mono text-xs font-bold text-[#141413] mb-1.5">
                  PLATAFORMA VEHICULAR (CATÁLOGO MAESTRO) *
                </label>
                <select id="garage-veh-select"
                        [(ngModel)]="newGarageForm.vehicle_id"
                        name="vehicle_id"
                        required
                        class="w-full px-3 py-2.5 bg-white border border-[#141413] font-mono text-xs">
                  <option [ngValue]="0">-- Selecciona marca, modelo y motor --</option>
                  <option *ngFor="let v of vehicles" [ngValue]="v.id">
                    {{ v.make }} {{ v.model }} ({{ v.year_from }}-{{ v.year_to }}) // {{ v.engine }}
                  </option>
                </select>
              </div>

              <div>
                <label for="garage-nickname" class="block font-mono text-xs font-bold text-[#141413] mb-1.5">
                  IDENTIFICADOR DE UNIDAD / FLOTA
                </label>
                <input id="garage-nickname"
                       type="text"
                       [(ngModel)]="newGarageForm.nickname"
                       name="nickname"
                       placeholder="Ej: Camioneta Faena Norte / Móvil 04"
                       class="w-full px-3 py-2 bg-white border border-[#141413] text-xs font-mono">
              </div>

              <div>
                <label for="garage-vin" class="block font-mono text-xs font-bold text-[#141413] mb-1.5">
                  NÚMERO DE CHASIS / VIN (17 CARACTERES)
                </label>
                <input id="garage-vin"
                       type="text"
                       [(ngModel)]="newGarageForm.vin"
                       name="vin"
                       maxlength="20"
                       placeholder="Ej: 8AJBA3CD201928374"
                       class="w-full px-3 py-2 bg-white border border-[#141413] font-mono text-xs uppercase">
              </div>

              <label class="flex items-center gap-2 text-xs font-mono cursor-pointer">
                <input type="checkbox" [(ngModel)]="newGarageForm.is_primary" name="is_primary" class="accent-[#C82020]">
                <span class="font-bold text-[#141413]">Establecer como chasis predeterminado de filtrado</span>
              </label>

              <button type="submit"
                      [disabled]="!newGarageForm.vehicle_id"
                      class="w-full py-3 bg-[#C82020] hover:bg-[#9E1616] disabled:bg-[#C8C3B8] text-white font-mono font-bold text-xs border border-[#141413] transition">
                GUARDAR PLACA DE CHASIS EN MI GARAJE
              </button>
            </form>
          </div>
        </div>

        <div class="lg:col-span-7 space-y-4">
          <div class="flex items-center justify-between border-b border-[#141413] pb-2">
            <h2 class="font-display text-lg font-bold text-[#141413]">Placas de Chasis Registradas</h2>
            <a routerLink="/catalog" class="font-mono text-xs font-bold text-[#C82020] hover:underline">
              IR AL CATÁLOGO CON FILTRO ACTIVO &rarr;
            </a>
          </div>

          <div *ngFor="let g of garageList"
               class="tech-sheet p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
               [ngClass]="activeGarage?.id === g.id ? 'border-2 border-[#146C32]' : ''">
            <div class="space-y-1">
              <div class="flex items-center gap-2 font-mono text-[10px]">
                <span class="px-2 py-0.5 bg-[#141413] text-white font-bold">PLACA #{{ g.id }}</span>
                <span *ngIf="activeGarage?.id === g.id" class="px-2 py-0.5 bg-[#146C32] text-white font-bold">
                  FILTRO ACTIVO
                </span>
              </div>
              <h3 class="font-display text-lg font-bold text-[#141413]">
                {{ g.nickname || (g.make + ' ' + g.model) }}
              </h3>
              <p class="font-mono text-xs text-[#52504A]">
                {{ g.make }} {{ g.model }} [{{ g.year_from }}-{{ g.year_to }}] &bull; MOTOR: <strong class="text-[#141413]">{{ g.engine }}</strong>
              </p>
              <p *ngIf="g.vin" class="font-mono text-xs text-[#1B365D] font-bold">
                CHASIS / VIN: {{ g.vin }}
              </p>
            </div>

            <div class="flex items-center gap-2 font-mono text-xs">
              <button type="button"
                      (click)="selectActiveVehicle(g)"
                      class="px-3.5 py-2 border border-[#141413] font-bold transition"
                      [ngClass]="activeGarage?.id === g.id
                        ? 'bg-[#146C32] text-white'
                        : 'bg-[#FAF8F5] hover:bg-[#141413] hover:text-white text-[#141413]'">
                {{ activeGarage?.id === g.id ? 'SELECCIONADO' : 'ACTIVAR FILTRO' }}
              </button>
              <button type="button"
                      (click)="removeGarageItem(g.id)"
                      aria-label="Eliminar vehículo del garaje"
                      class="px-3 py-2 border border-[#141413] bg-[#FAF8F5] hover:bg-[#C82020] hover:text-white text-[#141413] transition">
                <i class="fa-solid fa-trash-can"></i>
              </button>
            </div>
          </div>

          <div *ngIf="garageList.length === 0" class="tech-sheet p-10 text-center font-mono text-xs text-[#52504A]">
            No hay unidades registradas en tu garaje. Agrega un vehículo a la izquierda para activar el verificador automático de compatibilidad.
          </div>
        </div>
      </div>

      <!-- ==================================================== -->
      <!-- MÓDULO: ORDEN DE PEDIDO & PASARELA DE PAGO           -->
      <!-- ==================================================== -->
      <div *ngIf="activeTab === 'cart'" class="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
        <!-- Listado de Ítems en la Orden (7 cols) -->
        <div class="lg:col-span-7 space-y-4">
          <div class="tech-sheet overflow-hidden">
            <div class="px-5 py-3 bg-[#141413] text-white flex items-center justify-between font-mono text-xs">
              <span class="font-bold">DETALLE DE LA ORDEN DE COMPRA ({{ getCartCount() }} UNIDADES)</span>
              <button *ngIf="cartItems.length > 0"
                      type="button"
                      (click)="api.clearCart()"
                      class="text-[#C8C3B8] hover:text-white underline">
                Vaciar Orden
              </button>
            </div>

            <div *ngIf="cartItems.length === 0" class="p-12 text-center space-y-3">
              <p class="font-display font-bold text-base text-[#141413]">La orden de pedido se encuentra vacía</p>
              <a routerLink="/catalog"
                 class="inline-block px-5 py-2.5 bg-[#C82020] text-white font-mono text-xs font-bold border border-[#141413]">
                EXPLORAR CATÁLOGO DE REPUESTOS
              </a>
            </div>

            <div *ngIf="cartItems.length > 0" class="divide-y divide-[#C8C3B8]">
              <div *ngFor="let item of cartItems" class="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div class="flex items-center gap-3.5">
                  <img [src]="item.part.image_url" [alt]="item.part.name" class="w-16 h-16 object-cover border border-[#141413]">
                  <div>
                    <div class="font-mono text-[10px] font-bold text-[#C82020]">
                      {{ item.part.brand }} // OEM {{ item.part.oem_number }}
                    </div>
                    <a [routerLink]="['/parts', item.part.id]" class="font-display font-bold text-sm text-[#141413] hover:text-[#C82020]">
                      {{ item.part.name }}
                    </a>
                    <div class="font-mono text-[11px] text-[#52504A]">
                      SKU: {{ item.part.sku }} &bull; Unitario: \${{ api.getDiscountedPrice(item.part) | number:'1.2-2' }}
                    </div>
                  </div>
                </div>

                <div class="flex items-center gap-4 self-end sm:self-center font-mono">
                  <div class="flex items-center border border-[#141413] bg-white text-xs">
                    <button type="button" (click)="api.updateCartQuantity(item.part.id, item.quantity - 1)" class="px-2.5 py-1 hover:bg-[#E6E2D8] font-bold">-</button>
                    <span class="px-3 py-1 font-bold border-x border-[#141413]">{{ item.quantity }}</span>
                    <button type="button" (click)="api.updateCartQuantity(item.part.id, item.quantity + 1)" class="px-2.5 py-1 hover:bg-[#E6E2D8] font-bold">+</button>
                  </div>

                  <div class="text-right min-w-[85px]">
                    <div class="font-bold text-sm text-[#141413]">
                      \${{ (api.getDiscountedPrice(item.part) * item.quantity) | number:'1.2-2' }}
                    </div>
                  </div>

                  <button type="button"
                          (click)="api.removeFromCart(item.part.id)"
                          aria-label="Quitar ítem"
                          class="text-[#52504A] hover:text-[#C82020]">
                    <i class="fa-solid fa-xmark"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Formulario de Despacho y Liquidación (5 cols) -->
        <div class="lg:col-span-5" *ngIf="cartItems.length > 0">
          <div class="tech-sheet">
            <div class="px-5 py-3 bg-[#141413] text-white font-mono text-xs font-bold">
              DATOS DE DESPACHO Y LIQUIDACIÓN ELECTRÓNICA
            </div>

            <form (ngSubmit)="processCheckout()" class="p-5 space-y-4 text-xs">
              <div *ngIf="addresses.length > 0">
                <label for="saved-addr-select" class="block font-mono font-bold text-[#141413] mb-1">
                  DESTINO GUARDADO EN LIBRETA:
                </label>
                <select id="saved-addr-select"
                        [(ngModel)]="selectedAddressId"
                        name="savedAddr"
                        (change)="onSelectSavedAddress()"
                        class="w-full px-3 py-2 bg-white border border-[#141413] font-mono">
                  <option *ngFor="let a of addresses" [ngValue]="a.id">{{ a.label }} &mdash; {{ a.street }}, {{ a.city }}</option>
                </select>
              </div>

              <div class="grid grid-cols-2 gap-2.5">
                <div class="col-span-2">
                  <label class="block font-mono text-[10px] font-bold text-[#52504A] mb-1">RECEPTOR RESPONSABLE</label>
                  <input type="text" [(ngModel)]="checkoutForm.shipping_address.recipient_name" name="rec_name" required
                         class="w-full px-3 py-2 bg-white border border-[#141413] font-mono">
                </div>
                <div class="col-span-2">
                  <label class="block font-mono text-[10px] font-bold text-[#52504A] mb-1">DIRECCIÓN DE TALLER / DOMICILIO</label>
                  <input type="text" [(ngModel)]="checkoutForm.shipping_address.street" name="street" required
                         class="w-full px-3 py-2 bg-white border border-[#141413] font-mono">
                </div>
                <div>
                  <label class="block font-mono text-[10px] font-bold text-[#52504A] mb-1">CIUDAD</label>
                  <input type="text" [(ngModel)]="checkoutForm.shipping_address.city" name="city" required
                         class="w-full px-3 py-2 bg-white border border-[#141413] font-mono">
                </div>
                <div>
                  <label class="block font-mono text-[10px] font-bold text-[#52504A] mb-1">TELÉFONO</label>
                  <input type="text" [(ngModel)]="checkoutForm.shipping_address.phone" name="phone" required
                         class="w-full px-3 py-2 bg-white border border-[#141413] font-mono">
                </div>
              </div>

              <div class="pt-3 border-t border-[#C8C3B8] space-y-2.5">
                <div class="font-mono font-bold text-[#141413]">MEDIO DE PAGO AUTORIZADO</div>
                <div class="grid grid-cols-3 gap-2 font-mono text-[11px]">
                  <button type="button" (click)="checkoutForm.payment_method = 'CREDIT_CARD'"
                          class="py-2 px-2 border border-[#141413] font-bold"
                          [ngClass]="checkoutForm.payment_method === 'CREDIT_CARD' ? 'bg-[#141413] text-white' : 'bg-white text-[#141413]'">
                    CRÉDITO
                  </button>
                  <button type="button" (click)="checkoutForm.payment_method = 'DEBIT_CARD'"
                          class="py-2 px-2 border border-[#141413] font-bold"
                          [ngClass]="checkoutForm.payment_method === 'DEBIT_CARD' ? 'bg-[#141413] text-white' : 'bg-white text-[#141413]'">
                    DÉBITO
                  </button>
                  <button type="button" (click)="checkoutForm.payment_method = 'TRANSFER'"
                          class="py-2 px-2 border border-[#141413] font-bold"
                          [ngClass]="checkoutForm.payment_method === 'TRANSFER' ? 'bg-[#141413] text-white' : 'bg-white text-[#141413]'">
                    TRANSFERENCIA
                  </button>
                </div>

                <div class="grid grid-cols-2 gap-2">
                  <input type="text" [(ngModel)]="checkoutForm.card_holder" name="card_holder" placeholder="Titular"
                         class="px-3 py-2 bg-white border border-[#141413] font-mono">
                  <input type="text" [(ngModel)]="checkoutForm.card_number" name="card_number" placeholder="N° Tarjeta"
                         class="px-3 py-2 bg-white border border-[#141413] font-mono">
                </div>

                <label class="flex items-center gap-2 p-2.5 bg-[#FEF3C7] border border-[#9A4B06] text-[#9A4B06] font-mono text-[11px] cursor-pointer">
                  <input type="checkbox" [(ngModel)]="checkoutForm.simulate_failure" name="sim_fail" class="accent-[#C82020]">
                  <span>Simular rechazo bancario (Prueba de rollback transaccional)</span>
                </label>
              </div>

              <!-- Resumen Financiero Tabular -->
              <div class="bg-[#F2EFE9] border border-[#141413] p-4 space-y-1.5 font-mono">
                <div class="flex justify-between">
                  <span class="text-[#52504A]">SUBTOTAL NETO:</span>
                  <span class="font-bold">\${{ getCartSubtotal() | number:'1.2-2' }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-[#52504A]">IMPUESTO IVA (19%):</span>
                  <span class="font-bold">\${{ getCartTax() | number:'1.2-2' }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-[#52504A]">DESPACHO LOGÍSTICO:</span>
                  <span class="font-bold">\${{ getShippingCost() | number:'1.2-2' }}</span>
                </div>
                <div class="flex justify-between text-sm font-bold pt-2 border-t border-[#141413] text-[#141413]">
                  <span>TOTAL ORDEN:</span>
                  <span>\${{ getCartTotal() | number:'1.2-2' }} USD</span>
                </div>
              </div>

              <button type="submit"
                      [disabled]="processingCheckout"
                      class="w-full py-3.5 bg-[#C82020] hover:bg-[#9E1616] text-white font-mono font-bold text-xs border border-[#141413] shadow-[3px_3px_0px_#141413] transition">
                {{ processingCheckout ? 'PROCESANDO TRANSACCIÓN...' : 'EMITIR ORDEN Y PROCESAR PAGO' }}
              </button>
            </form>
          </div>
        </div>
      </div>

      <!-- ==================================================== -->
      <!-- MÓDULO: PEDIDOS, SEGUIMIENTO Y RECEPCIÓN             -->
      <!-- ==================================================== -->
      <div *ngIf="activeTab === 'orders'" class="space-y-6 animate-fade-in">
        <div *ngIf="orders.length === 0" class="tech-sheet p-12 text-center font-mono text-xs text-[#52504A]">
          No registras órdenes de compra emitidas hasta la fecha.
        </div>

        <div *ngFor="let ord of orders" class="tech-sheet overflow-hidden">
          <!-- Encabezado de Orden -->
          <div class="bg-[#141413] text-white px-5 py-3 flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
            <div class="flex flex-wrap items-center gap-4">
              <span class="px-2 py-0.5 bg-[#C82020] font-bold">ORDEN {{ ord.order_number }}</span>
              <span>FACTURA: <strong>{{ ord.invoice_number }}</strong></span>
              <span class="text-[#C8C3B8]">FECHA: {{ ord.created_at | date:'dd/MM/yyyy HH:mm' }}</span>
            </div>
            <div class="flex items-center gap-3">
              <span class="font-bold text-sm">TOTAL: \${{ ord.total_amount | number:'1.2-2' }}</span>
              <button type="button"
                      (click)="openInvoiceModal(ord)"
                      class="px-3 py-1 bg-[#FAF8F5] text-[#141413] font-bold hover:bg-[#E6E2D8] transition">
                <i class="fa-solid fa-file-invoice mr-1"></i> VER FACTURA
              </button>
            </div>
          </div>

          <!-- Ítems y Estado de Despacho por Proveedor -->
          <div class="divide-y divide-[#C8C3B8]">
            <div *ngFor="let item of ord.items" class="p-5 space-y-4">
              <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div class="space-y-1">
                  <div class="font-mono text-[11px] text-[#52504A]">
                    OEM: <strong class="text-[#141413]">{{ item.oem_number }}</strong>
                    &bull; SKU: {{ item.sku }}
                    &bull; PROVEEDOR: <strong class="text-[#141413]">{{ item.shop_name }}</strong>
                  </div>
                  <h4 class="font-display font-bold text-base text-[#141413]">
                    {{ item.part_name }} (x{{ item.quantity }} un.)
                  </h4>
                  <div class="font-mono text-xs text-[#1B365D]" *ngIf="item.tracking_number">
                    TRANSPORTE: <strong>{{ item.carrier_name }}</strong> // GUÍA: <strong>{{ item.tracking_number }}</strong>
                  </div>
                </div>

                <div class="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <span class="px-2.5 py-1 border border-[#141413] bg-[#E6E2D8] font-bold">
                    {{ getStatusLabel(item.item_status) }}
                  </span>

                  <button *ngIf="item.item_status === 'SHIPPED' || item.item_status === 'IN_TRANSIT'"
                          type="button"
                          (click)="confirmItemDelivery(ord.id, item.id)"
                          class="px-3 py-1.5 bg-[#146C32] text-white font-bold border border-[#141413]">
                    CONFIRMAR RECEPCIÓN
                  </button>

                  <button *ngIf="item.item_status === 'DELIVERED'"
                          type="button"
                          (click)="openReviewModal(ord.id, item)"
                          class="px-3 py-1.5 bg-[#141413] text-white font-bold">
                    EVALUAR PIEZA
                  </button>

                  <button *ngIf="item.item_status !== 'RETURN_REQUESTED' && item.item_status !== 'REFUNDED'"
                          type="button"
                          (click)="openDisputeModal(ord.id, item)"
                          class="px-3 py-1.5 bg-white hover:bg-[#FDE8E8] text-[#C82020] border border-[#C82020] font-bold">
                    SOLICITAR GARANTÍA
                  </button>
                </div>
              </div>

              <!-- Barra de Progreso Logístico Lineal -->
              <div class="grid grid-cols-5 gap-1 pt-2 font-mono text-[10px]">
                <div *ngFor="let step of trackingSteps; let idx = index"
                     class="p-2 border text-center"
                     [ngClass]="getStepNumber(item.item_status) >= (idx + 1)
                       ? 'bg-[#141413] text-white border-[#141413] font-bold'
                       : 'bg-[#F2EFE9] text-[#78756D] border-[#C8C3B8]'">
                  {{ step.label }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ==================================================== -->
      <!-- MÓDULO: GARANTÍAS & RECLAMOS TÉCNICOS                -->
      <!-- ==================================================== -->
      <div *ngIf="activeTab === 'disputes'" class="space-y-4 animate-fade-in">
        <div *ngIf="disputes.length === 0" class="tech-sheet p-12 text-center font-mono text-xs text-[#52504A]">
          No tienes expedientes de garantía o reclamos abiertos.
        </div>

        <div *ngFor="let d of disputes" class="tech-sheet p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#C8C3B8] font-mono text-xs">
            <div>
              <span class="font-bold text-[#C82020]">EXPEDIENTE #{{ d.id }}</span>
              <span class="mx-2">//</span>
              <span class="font-bold text-[#141413]">{{ d.part_name }} (OEM: {{ d.oem_number }})</span>
            </div>
            <span class="px-2.5 py-1 bg-[#141413] text-white font-bold">
              {{ getDisputeStatusLabel(d.status) }}
            </span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div class="p-3 bg-[#F2EFE9] border border-[#C8C3B8]">
              <div class="font-mono text-[10px] font-bold text-[#52504A]">CAUSAL INVOCADA</div>
              <div class="font-bold text-[#141413] mt-1">{{ d.reason }}</div>
              <p class="text-[#52504A] mt-1">{{ d.description }}</p>
            </div>
            <div class="p-3 bg-[#F2EFE9] border border-[#C8C3B8]">
              <div class="font-mono text-[10px] font-bold text-[#52504A]">DESCARGO DEL PROVEEDOR ({{ d.shop_name }})</div>
              <p class="text-[#141413] mt-1">{{ d.seller_response || 'Pendiente de pronunciamiento técnico del vendedor.' }}</p>
            </div>
            <div class="p-3 bg-[#F2EFE9] border border-[#C8C3B8]">
              <div class="font-mono text-[10px] font-bold text-[#52504A]">DICTAMEN DE AUDITORÍA ADMIN</div>
              <p class="text-[#141413] mt-1">{{ d.admin_resolution_notes || 'En revisión por mesa de garantías.' }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- ==================================================== -->
      <!-- MÓDULO: REPUESTOS GUARDADOS                          -->
      <!-- ==================================================== -->
      <div *ngIf="activeTab === 'favorites'" class="grid grid-cols-1 md:grid-cols-3 gap-5 animate-fade-in">
        <div *ngIf="favorites.length === 0" class="col-span-3 tech-sheet p-12 text-center font-mono text-xs text-[#52504A]">
          No tienes fichas técnicas guardadas en tu listado de seguimiento.
        </div>

        <div *ngFor="let p of favorites" class="part-card p-4 flex flex-col justify-between space-y-4">
          <div>
            <div class="flex justify-between items-center font-mono text-xs pb-2 border-b border-[#C8C3B8]">
              <span class="font-bold text-[#C82020]">OEM {{ p.oem_number }}</span>
              <button type="button" (click)="removeFav(p.id)" class="text-[#52504A] hover:text-[#C82020]">QUITAR</button>
            </div>
            <a [routerLink]="['/parts', p.id]" class="font-display font-bold text-base text-[#141413] hover:text-[#C82020] block mt-2">
              {{ p.name }}
            </a>
            <div class="font-mono text-lg font-bold text-[#141413] mt-2">
              \${{ api.getDiscountedPrice(p) | number:'1.2-2' }}
            </div>
          </div>
          <button type="button"
                  (click)="api.addToCart(p, 1)"
                  class="w-full py-2 bg-[#141413] hover:bg-[#C82020] text-white font-mono text-xs font-bold transition">
            + AÑADIR A LA ORDEN
          </button>
        </div>
      </div>

      <!-- ==================================================== -->
      <!-- MÓDULO: LIBRETA DE DIRECCIONES Y DATOS FISCALES      -->
      <!-- ==================================================== -->
      <div *ngIf="activeTab === 'addresses'" class="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
        <div class="lg:col-span-6 tech-sheet p-5 space-y-4">
          <div class="font-mono text-xs font-bold text-[#141413] border-b border-[#141413] pb-2">
            LIBRETA DE DESTINOS DE DESPACHO
          </div>

          <div *ngFor="let a of addresses" class="p-3 bg-[#F2EFE9] border border-[#C8C3B8] flex items-center justify-between text-xs font-mono">
            <div>
              <div class="font-bold text-[#141413]">{{ a.label }} &mdash; {{ a.recipient_name }}</div>
              <div class="text-[#52504A]">{{ a.street }}, {{ a.city }} ({{ a.phone }})</div>
            </div>
            <button type="button" (click)="deleteAddr(a.id)" class="text-[#C82020] font-bold">ELIMINAR</button>
          </div>

          <form (ngSubmit)="submitAddAddress()" class="space-y-2.5 pt-2 border-t border-[#C8C3B8] text-xs font-mono">
            <div class="font-bold text-[#141413]">AGREGAR NUEVO DESTINO</div>
            <div class="grid grid-cols-2 gap-2">
              <input type="text" [(ngModel)]="newAddressForm.label" name="a_label" placeholder="Etiqueta (Ej: Taller)" class="px-3 py-2 bg-white border border-[#141413]">
              <input type="text" [(ngModel)]="newAddressForm.recipient_name" name="a_rec" placeholder="Destinatario" class="px-3 py-2 bg-white border border-[#141413]">
              <input type="text" [(ngModel)]="newAddressForm.street" name="a_str" placeholder="Calle y Número" class="col-span-2 px-3 py-2 bg-white border border-[#141413]">
              <input type="text" [(ngModel)]="newAddressForm.city" name="a_city" placeholder="Ciudad" class="px-3 py-2 bg-white border border-[#141413]">
              <input type="text" [(ngModel)]="newAddressForm.phone" name="a_phone" placeholder="Teléfono" class="px-3 py-2 bg-white border border-[#141413]">
            </div>
            <button type="submit" class="w-full py-2.5 bg-[#141413] text-white font-bold">GUARDAR DESTINO</button>
          </form>
        </div>

        <div class="lg:col-span-6 tech-sheet p-5 space-y-4">
          <div class="font-mono text-xs font-bold text-[#141413] border-b border-[#141413] pb-2">
            FICHA DE FACTURACIÓN DEL OPERADOR
          </div>
          <form (ngSubmit)="saveProfile()" class="space-y-3 text-xs font-mono">
            <div>
              <label class="block text-[10px] text-[#52504A] font-bold mb-1">NOMBRE COMPLETO / RAZÓN SOCIAL</label>
              <input type="text" [(ngModel)]="profileForm.name" name="p_name" class="w-full px-3 py-2 bg-white border border-[#141413]">
            </div>
            <div>
              <label class="block text-[10px] text-[#52504A] font-bold mb-1">RUT / IDENTIFICACIÓN TRIBUTARIA</label>
              <input type="text" [(ngModel)]="profileForm.tax_id" name="p_tax" class="w-full px-3 py-2 bg-white border border-[#141413]">
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block text-[10px] text-[#52504A] font-bold mb-1">TELÉFONO</label>
                <input type="text" [(ngModel)]="profileForm.phone" name="p_phone" class="w-full px-3 py-2 bg-white border border-[#141413]">
              </div>
              <div>
                <label class="block text-[10px] text-[#52504A] font-bold mb-1">CIUDAD</label>
                <input type="text" [(ngModel)]="profileForm.city" name="p_city" class="w-full px-3 py-2 bg-white border border-[#141413]">
              </div>
            </div>
            <button type="submit" class="w-full py-2.5 bg-[#C82020] text-white font-bold border border-[#141413]">
              ACTUALIZAR DATOS DE FACTURACIÓN
            </button>
          </form>
        </div>
      </div>
    </div>

    <!-- MODAL: EVALUAR REPUESTO -->
    <div *ngIf="reviewModalOpen" class="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 no-print">
      <div class="bg-[#FAF8F5] border-2 border-[#141413] shadow-[8px_8px_0px_#141413] max-w-md w-full p-6 space-y-4">
        <div class="flex items-center justify-between border-b border-[#141413] pb-2 font-mono text-xs font-bold">
          <span>EVALUACIÓN TÉCNICA DE REPUESTO</span>
          <button type="button" (click)="reviewModalOpen = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="font-display font-bold text-sm">{{ reviewForm.part_name }}</div>
        <div class="flex gap-2 font-mono text-xs">
          <button *ngFor="let r of [1,2,3,4,5]" type="button" (click)="reviewForm.rating = r"
                  class="px-3 py-1.5 border border-[#141413] font-bold"
                  [ngClass]="reviewForm.rating >= r ? 'bg-[#141413] text-white' : 'bg-white'">
            {{ r }} ★
          </button>
        </div>
        <textarea [(ngModel)]="reviewForm.comment" rows="3" placeholder="Observaciones de calce e instalación..."
                  class="w-full p-3 bg-white border border-[#141413] text-xs font-mono"></textarea>
        <div class="flex justify-end gap-2 font-mono text-xs">
          <button type="button" (click)="reviewModalOpen = false" class="px-4 py-2 border border-[#141413]">CANCELAR</button>
          <button type="button" (click)="submitReview()" class="px-4 py-2 bg-[#C82020] text-white font-bold border border-[#141413]">PUBLICAR</button>
        </div>
      </div>
    </div>

    <!-- MODAL: SOLICITAR GARANTÍA -->
    <div *ngIf="disputeModalOpen" class="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 no-print">
      <div class="bg-[#FAF8F5] border-2 border-[#141413] shadow-[8px_8px_0px_#141413] max-w-md w-full p-6 space-y-4">
        <div class="flex items-center justify-between border-b border-[#141413] pb-2 font-mono text-xs font-bold text-[#C82020]">
          <span>APERTURA DE EXPEDIENTE DE GARANTÍA</span>
          <button type="button" (click)="disputeModalOpen = false" class="text-[#141413]"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="font-display font-bold text-sm">{{ disputeForm.part_name }}</div>
        <select [(ngModel)]="disputeForm.reason" class="w-full px-3 py-2 bg-white border border-[#141413] text-xs font-mono">
          <option value="Incompatibilidad técnica con mi vehículo (Fitment)">Incompatibilidad técnica con mi vehículo (Fitment)</option>
          <option value="Defecto de fábrica o falla prematura">Defecto de fábrica o falla prematura</option>
          <option value="Pieza dañada en el transporte">Pieza dañada en el transporte</option>
          <option value="Código OEM recibido distinto al publicado">Código OEM recibido distinto al publicado</option>
        </select>
        <textarea [(ngModel)]="disputeForm.description" rows="3" placeholder="Detalle el síntoma técnico o discrepancia de código OEM..."
                  class="w-full p-3 bg-white border border-[#141413] text-xs font-mono"></textarea>
        <div class="flex justify-end gap-2 font-mono text-xs">
          <button type="button" (click)="disputeModalOpen = false" class="px-4 py-2 border border-[#141413]">CANCELAR</button>
          <button type="button" (click)="submitDispute()" class="px-4 py-2 bg-[#C82020] text-white font-bold border border-[#141413]">ABRIR RECLAMO</button>
        </div>
      </div>
    </div>

    <!-- MODAL IMPRIMIBLE: FACTURA COMERCIAL ELECTRÓNICA -->
    <div *ngIf="selectedInvoiceOrder" class="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div class="bg-white border-2 border-[#141413] shadow-[8px_8px_0px_#141413] max-w-2xl w-full overflow-hidden printable-area font-mono">
        <div class="bg-[#141413] text-white px-6 py-4 flex items-center justify-between">
          <div>
            <div class="text-[10px] text-[#C82020] font-bold">DOCUMENTO TRIBUTARIO ELECTRÓNICO</div>
            <h3 class="text-lg font-bold">{{ selectedInvoiceOrder.invoice_number }}</h3>
          </div>
          <div class="flex gap-2 no-print">
            <button type="button" (click)="printWindow()" class="px-3 py-1.5 bg-[#C82020] text-white text-xs font-bold">
              IMPRIMIR / PDF
            </button>
            <button type="button" (click)="selectedInvoiceOrder = null" class="px-2.5 py-1.5 bg-[#2E2D2A] text-white text-xs">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>

        <div class="p-6 space-y-5 text-xs">
          <div class="grid grid-cols-2 gap-4 border-b border-[#141413] pb-4">
            <div>
              <div class="text-[10px] text-[#52504A] font-bold">EMISOR</div>
              <div class="font-bold text-sm text-[#141413]">AUTOPARTS INDUSTRIAL MARKETPLACE SPA</div>
              <div>RUT: 76.900.100-K</div>
              <div>ORDEN: <strong>{{ selectedInvoiceOrder.order_number }}</strong></div>
            </div>
            <div class="text-right">
              <div class="text-[10px] text-[#52504A] font-bold">RECEPTOR</div>
              <div class="font-bold text-sm text-[#141413]">{{ selectedInvoiceOrder.buyer_name || currentUser?.name }}</div>
              <div>{{ selectedInvoiceOrder.shipping_address?.street }}, {{ selectedInvoiceOrder.shipping_address?.city }}</div>
              <div>TX: <strong>{{ selectedInvoiceOrder.transaction_code }}</strong></div>
            </div>
          </div>

          <table class="w-full text-left border-collapse border border-[#141413]">
            <thead>
              <tr class="bg-[#E6E2D8] border-b border-[#141413] text-[11px]">
                <th class="p-2 border-r border-[#141413]">CÓDIGO OEM</th>
                <th class="p-2 border-r border-[#141413]">DESCRIPCIÓN</th>
                <th class="p-2 text-center border-r border-[#141413]">CANT.</th>
                <th class="p-2 text-right border-r border-[#141413]">UNITARIO</th>
                <th class="p-2 text-right">SUBTOTAL</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#C8C3B8]">
              <tr *ngFor="let it of selectedInvoiceOrder.items">
                <td class="p-2 font-bold border-r border-[#C8C3B8]">{{ it.oem_number }}</td>
                <td class="p-2 border-r border-[#C8C3B8]">{{ it.part_name }}</td>
                <td class="p-2 text-center border-r border-[#C8C3B8]">{{ it.quantity }}</td>
                <td class="p-2 text-right border-r border-[#C8C3B8]">\${{ it.unit_price | number:'1.2-2' }}</td>
                <td class="p-2 text-right font-bold">\${{ it.subtotal | number:'1.2-2' }}</td>
              </tr>
            </tbody>
          </table>

          <div class="flex justify-end">
            <div class="w-64 space-y-1 border border-[#141413] p-3 bg-[#F2EFE9]">
              <div class="flex justify-between"><span>SUBTOTAL NETO:</span><span>\${{ selectedInvoiceOrder.subtotal | number:'1.2-2' }}</span></div>
              <div class="flex justify-between"><span>IVA (19%):</span><span>\${{ selectedInvoiceOrder.tax_amount | number:'1.2-2' }}</span></div>
              <div class="flex justify-between"><span>DESPACHO:</span><span>\${{ selectedInvoiceOrder.shipping_cost | number:'1.2-2' }}</span></div>
              <div class="flex justify-between font-bold text-sm border-t border-[#141413] pt-1.5">
                <span>TOTAL PAGADO:</span>
                <span>\${{ selectedInvoiceOrder.total_amount | number:'1.2-2' }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class BuyerPanelComponent implements OnInit {
  activeTab: 'garage' | 'cart' | 'orders' | 'disputes' | 'favorites' | 'addresses' = 'garage';

  currentUser: User | null = null;
  activeGarage: GarageItem | null = null;
  vehicles: Vehicle[] = [];
  garageList: GarageItem[] = [];
  cartItems: CartItem[] = [];
  orders: any[] = [];
  disputes: any[] = [];
  favorites: Part[] = [];
  addresses: any[] = [];

  newGarageForm = { vehicle_id: 0, nickname: '', vin: '', is_primary: true };

  selectedAddressId: number | null = null;
  checkoutForm = {
    shipping_address: {
      label: 'Taller / Domicilio',
      recipient_name: 'Nicolás Rojas',
      street: 'Av. Nueva Providencia 1860, Depto 704',
      city: 'Santiago',
      state: 'Región Metropolitana',
      zip_code: '7500000',
      phone: '+56 9 7654 3210'
    },
    payment_method: 'CREDIT_CARD',
    card_holder: 'NICOLAS ROJAS',
    card_number: '4532 8819 0012 4532',
    simulate_failure: false
  };
  processingCheckout = false;
  selectedInvoiceOrder: any = null;

  reviewModalOpen = false;
  reviewForm = { order_id: 0, part_id: 0, part_name: '', rating: 5, comment: '' };

  disputeModalOpen = false;
  disputeForm = {
    order_id: 0,
    order_item_id: 0,
    part_name: '',
    reason: 'Incompatibilidad técnica con mi vehículo (Fitment)',
    description: ''
  };

  newAddressForm = {
    label: '',
    recipient_name: '',
    street: '',
    city: '',
    state: '',
    zip_code: '',
    phone: '',
    is_default: false
  };

  profileForm = { name: '', tax_id: '', phone: '', city: '' };

  trackingSteps = [
    { key: 'PAID', label: 'PAGADO', icon: 'fa-credit-card' },
    { key: 'PREPARING', label: 'EN BODEGA', icon: 'fa-boxes-packing' },
    { key: 'SHIPPED', label: 'DESPACHADO', icon: 'fa-truck-ramp-box' },
    { key: 'IN_TRANSIT', label: 'EN TRÁNSITO', icon: 'fa-truck-fast' },
    { key: 'DELIVERED', label: 'ENTREGADO', icon: 'fa-circle-check' }
  ];

  constructor(
    public api: ApiService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      const tab = params.get('tab') as any;
      if (tab && ['garage', 'cart', 'orders', 'disputes', 'favorites', 'addresses'].includes(tab)) {
        this.activeTab = tab;
      }
    });

    this.api.currentUser$.subscribe(u => {
      this.currentUser = u;
      if (u) {
        this.profileForm = {
          name: u.name || '',
          tax_id: u.tax_id || '',
          phone: u.phone || '',
          city: u.city || ''
        };
        this.loadAllBuyerData();
      }
    });

    this.api.activeGarage$.subscribe(g => (this.activeGarage = g));
    this.api.cart$.subscribe(c => (this.cartItems = c));

    this.api.getVehicles().subscribe({
      next: (v) => (this.vehicles = v),
      error: () => {}
    });
  }

  loadAllBuyerData(): void {
    this.loadGarage();
    this.loadAddresses();
    this.loadOrders();
    this.loadDisputes();
    this.loadFavorites();
  }

  loadGarage(): void {
    this.api.getGarage().subscribe({
      next: (list) => {
        this.garageList = list;
        if (list.length > 0 && !this.activeGarage) {
          const primary = list.find(g => g.is_primary) || list[0];
          this.api.setActiveGarage(primary);
        }
      },
      error: () => {}
    });
  }

  selectActiveVehicle(g: GarageItem): void {
    this.api.setActiveGarage(g);
    this.api.showToast('Vehículo Activo', `Filtro configurado para ${g.make} ${g.model}`, 'success');
  }

  submitAddGarage(): void {
    if (!this.newGarageForm.vehicle_id) return;
    this.api.addGarageVehicle(this.newGarageForm).subscribe({
      next: () => {
        this.api.showToast('Vehículo Guardado', 'Se agregó el vehículo a Mi Garaje.', 'success');
        this.newGarageForm = { vehicle_id: 0, nickname: '', vin: '', is_primary: false };
        this.loadGarage();
      },
      error: (err) => this.api.showToast('Error', err?.error?.message || 'No se pudo guardar.', 'error')
    });
  }

  removeGarageItem(id: number): void {
    this.api.deleteGarageVehicle(id).subscribe({
      next: () => {
        if (this.activeGarage?.id === id) {
          this.api.setActiveGarage(null);
        }
        this.loadGarage();
        this.api.showToast('Eliminado', 'Vehículo eliminado de Mi Garaje.', 'info');
      }
    });
  }

  loadAddresses(): void {
    this.api.getAddresses().subscribe({
      next: (addrs) => {
        this.addresses = addrs;
        if (addrs.length > 0 && !this.selectedAddressId) {
          const def = addrs.find(a => a.is_default) || addrs[0];
          this.selectedAddressId = def.id;
          this.onSelectSavedAddress();
        }
      },
      error: () => {}
    });
  }

  onSelectSavedAddress(): void {
    const found = this.addresses.find(a => a.id == this.selectedAddressId);
    if (found) {
      this.checkoutForm.shipping_address = {
        label: found.label,
        recipient_name: found.recipient_name,
        street: found.street,
        city: found.city,
        state: found.state,
        zip_code: found.zip_code,
        phone: found.phone
      };
    }
  }

  getCartCount(): number {
    return this.cartItems.reduce((acc, i) => acc + i.quantity, 0);
  }

  getCartSubtotal(): number {
    return Number(
      this.cartItems.reduce((acc, i) => acc + this.api.getDiscountedPrice(i.part) * i.quantity, 0).toFixed(2)
    );
  }

  getCartTax(): number {
    return Number((this.getCartSubtotal() * 0.19).toFixed(2));
  }

  getShippingCost(): number {
    return this.cartItems.length > 0 ? 15.0 : 0;
  }

  getCartTotal(): number {
    return Number((this.getCartSubtotal() + this.getCartTax() + this.getShippingCost()).toFixed(2));
  }

  processCheckout(): void {
    if (this.cartItems.length === 0) return;
    this.processingCheckout = true;
    const payload = {
      items: this.cartItems.map(i => ({ part_id: i.part.id, quantity: i.quantity })),
      shipping_address: this.checkoutForm.shipping_address,
      payment_method: this.checkoutForm.payment_method,
      card_holder: this.checkoutForm.card_holder,
      card_number: this.checkoutForm.card_number,
      simulate_failure: this.checkoutForm.simulate_failure
    };

    this.api.checkout(payload).subscribe({
      next: (res) => {
        this.processingCheckout = false;
        const order = this.api.extractObject(res, ['order', 'data']);
        this.api.clearCart();
        this.api.showToast('¡Compra Aprobada!', `Orden ${order.order_number || ''} generada con éxito.`, 'success');
        this.loadOrders();
        this.activeTab = 'orders';
        if (order && order.order_number) {
          this.selectedInvoiceOrder = order;
        }
      },
      error: (err) => {
        this.processingCheckout = false;
        this.api.showToast(
          'Pago Rechazado en Pasarela',
          err?.error?.message || 'El banco emisor rechazó la transacción (Simulación activa).',
          'error'
        );
      }
    });
  }

  loadOrders(): void {
    this.api.getBuyerOrders().subscribe({
      next: (ords) => (this.orders = ords),
      error: () => {}
    });
  }

  openInvoiceModal(ord: any): void {
    this.api.getOrderInvoice(ord.id).subscribe({
      next: (res) => {
        this.selectedInvoiceOrder = this.api.extractObject(res, ['invoice', 'order', 'data']);
      },
      error: () => {
        this.selectedInvoiceOrder = ord;
      }
    });
  }

  printWindow(): void {
    window.print();
  }

  confirmItemDelivery(orderId: number, itemId: number): void {
    this.api.confirmDelivery(orderId, itemId).subscribe({
      next: () => {
        this.api.showToast('Recepción Confirmada', 'Has confirmado la entrega conforme del repuesto.', 'success');
        this.loadOrders();
      },
      error: (err) => this.api.showToast('Error', err?.error?.message || 'No se pudo confirmar.', 'error')
    });
  }

  openReviewModal(orderId: number, item: any): void {
    this.reviewForm = {
      order_id: orderId,
      part_id: item.part_id,
      part_name: item.part_name,
      rating: 5,
      comment: ''
    };
    this.reviewModalOpen = true;
  }

  submitReview(): void {
    this.api.createReview({
      order_id: this.reviewForm.order_id,
      part_id: this.reviewForm.part_id,
      rating: this.reviewForm.rating,
      comment: this.reviewForm.comment
    }).subscribe({
      next: () => {
        this.reviewModalOpen = false;
        this.api.showToast('Reseña Publicada', '¡Gracias por calificar este repuesto!', 'success');
      },
      error: (err) => this.api.showToast('Error', err?.error?.message || 'No se pudo publicar la reseña.', 'error')
    });
  }

  openDisputeModal(orderId: number, item: any): void {
    this.disputeForm = {
      order_id: orderId,
      order_item_id: item.id,
      part_name: item.part_name,
      reason: 'Incompatibilidad técnica con mi vehículo (Fitment)',
      description: ''
    };
    this.disputeModalOpen = true;
  }

  submitDispute(): void {
    if (!this.disputeForm.description.trim()) return;
    this.api.createDispute({
      order_id: this.disputeForm.order_id,
      order_item_id: this.disputeForm.order_item_id,
      reason: this.disputeForm.reason,
      description: this.disputeForm.description
    }).subscribe({
      next: () => {
        this.disputeModalOpen = false;
        this.api.showToast('Reclamo Abierto', 'Tu solicitud de garantía fue enviada al vendedor y mediación.', 'warning');
        this.loadDisputes();
        this.loadOrders();
        this.activeTab = 'disputes';
      },
      error: (err) => this.api.showToast('Error', err?.error?.message || 'No se pudo crear el reclamo.', 'error')
    });
  }

  loadDisputes(): void {
    this.api.getBuyerDisputes().subscribe({
      next: (d) => (this.disputes = d),
      error: () => {}
    });
  }

  loadFavorites(): void {
    this.api.getFavorites().subscribe({
      next: (f) => (this.favorites = f),
      error: () => {}
    });
  }

  removeFav(partId: number): void {
    this.api.removeFavorite(partId).subscribe({
      next: () => this.loadFavorites()
    });
  }

  submitAddAddress(): void {
    if (!this.newAddressForm.street || !this.newAddressForm.city) return;
    this.api.addAddress(this.newAddressForm).subscribe({
      next: () => {
        this.api.showToast('Dirección Guardada', 'Nueva dirección añadida a tu libreta.', 'success');
        this.newAddressForm = { label: '', recipient_name: '', street: '', city: '', state: '', zip_code: '', phone: '', is_default: false };
        this.loadAddresses();
      }
    });
  }

  deleteAddr(id: number): void {
    this.api.deleteAddress(id).subscribe({
      next: () => this.loadAddresses()
    });
  }

  saveProfile(): void {
    this.api.updateProfile(this.profileForm).subscribe({
      next: () => this.api.showToast('Perfil Actualizado', 'Tus datos fueron guardados correctamente.', 'success')
    });
  }

  getStepNumber(status: string): number {
    switch (status) {
      case 'PAID': return 1;
      case 'PREPARING': return 2;
      case 'SHIPPED': return 3;
      case 'IN_TRANSIT': return 4;
      case 'DELIVERED': return 5;
      default: return 1;
    }
  }

  getStatusLabel(status: string): string {
    switch (status) {
      case 'PAID': return 'PAGADO / CONFIRMADO';
      case 'PREPARING': return 'EN PREPARACIÓN BODEGA';
      case 'SHIPPED': return 'DESPACHADO AL COURIER';
      case 'IN_TRANSIT': return 'EN TRÁNSITO';
      case 'DELIVERED': return 'ENTREGADO CONFORME';
      case 'RETURN_REQUESTED': return 'EN RECLAMO DE GARANTÍA';
      case 'REFUNDED': return 'REEMBOLSADO';
      default: return status;
    }
  }

  getDisputeStatusLabel(status: string): string {
    switch (status) {
      case 'OPEN': return 'ABIERTO // ESPERANDO PROVEEDOR';
      case 'SELLER_RESPONDED': return 'CON DESCARGOS DEL PROVEEDOR';
      case 'RESOLVED_REFUND': return 'RESUELTO: REEMBOLSO APROBADO';
      case 'RESOLVED_RELEASED': return 'RESUELTO: FONDOS LIBERADOS';
      default: return status;
    }
  }
}
