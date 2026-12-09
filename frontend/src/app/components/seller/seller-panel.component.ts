import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, Part, Category, Vehicle, User } from '../../services/api.service';

@Component({
  selector: 'app-seller-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <!-- ENCABEZADO DE TERMINAL DE BODEGA / PROVEEDOR -->
    <section class="industrial-grid-bg text-[#FAF8F5] border-b-2 border-[#141413] py-6 px-4 sm:px-6 no-print">
      <div class="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="px-2 py-0.5 bg-[#C82020] text-white font-bold">TERMINAL DE PROVEEDOR</span>
            <span *ngIf="currentUser?.verified_seller" class="px-2 py-0.5 bg-[#1B365D] text-white font-bold">
              [DISTRIBUIDOR OEM HOMOLOGADO]
            </span>
          </div>
          <h1 class="font-display text-2xl font-bold tracking-tight text-white mt-1">
            {{ currentUser?.shop_name || 'Centro de Gestión de Inventario y Despacho' }}
          </h1>
          <p class="font-mono text-xs text-[#C8C3B8]">
            OPERADOR: {{ currentUser?.name }} &bull; RUT: {{ currentUser?.tax_id || '76.543.210-K' }} &bull; PLAZA: {{ currentUser?.city || 'Santiago' }}
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3 font-mono text-xs">
          <button *ngIf="currentUser?.role !== 'SELLER' && currentUser?.role !== 'ADMIN'"
                  type="button"
                  (click)="switchToSellerDemo()"
                  class="px-4 py-2.5 bg-[#FAF8F5] text-[#141413] font-bold border border-[#141413]">
            ACTIVAR SESIÓN VENDEDOR DEMO
          </button>

          <button type="button"
                  (click)="openNewPartModal()"
                  class="px-4 py-2.5 bg-[#C82020] hover:bg-[#9E1616] text-white font-bold border border-white/20 flex items-center gap-2">
            <i class="fa-solid fa-plus" aria-hidden="true"></i>
            <span>INGRESAR NUEVA FICHA OEM</span>
          </button>
        </div>
      </div>
    </section>

    <!-- BARRA DE MÓDULOS OPERATIVOS DEL VENDEDOR -->
    <div class="bg-[#E6E2D8] border-b border-[#141413] no-print">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 flex items-stretch overflow-x-auto font-mono text-xs font-bold">
        <button type="button"
                (click)="activeTab = 'dashboard'"
                class="px-5 py-3.5 border-r border-[#C8C3B8] whitespace-nowrap transition"
                [ngClass]="activeTab === 'dashboard' ? 'bg-[#141413] text-white' : 'text-[#141413] hover:bg-[#FAF8F5]'">
          LIBRO MAYOR & LIQUIDACIONES
        </button>
        <button type="button"
                (click)="activeTab = 'inventory'"
                class="px-5 py-3.5 border-r border-[#C8C3B8] whitespace-nowrap transition"
                [ngClass]="activeTab === 'inventory' ? 'bg-[#141413] text-white' : 'text-[#141413] hover:bg-[#FAF8F5]'">
          CATÁLOGO OEM & STOCK ({{ sellerParts.length }})
        </button>
        <button type="button"
                (click)="activeTab = 'orders'"
                class="px-5 py-3.5 border-r border-[#C8C3B8] whitespace-nowrap transition"
                [ngClass]="activeTab === 'orders' ? 'bg-[#141413] text-white' : 'text-[#141413] hover:bg-[#FAF8F5]'">
          ÓRDENES DE DESPACHO ({{ sellerOrders.length }})
        </button>
        <button type="button"
                (click)="activeTab = 'questions'"
                class="px-5 py-3.5 border-r border-[#C8C3B8] whitespace-nowrap transition"
                [ngClass]="activeTab === 'questions' ? 'bg-[#141413] text-white' : 'text-[#141413] hover:bg-[#FAF8F5]'">
          CONSULTAS TÉCNICAS ({{ sellerQuestions.length }})
        </button>
        <button type="button"
                (click)="activeTab = 'disputes'"
                class="px-5 py-3.5 border-r border-[#C8C3B8] whitespace-nowrap transition"
                [ngClass]="activeTab === 'disputes' ? 'bg-[#141413] text-white' : 'text-[#141413] hover:bg-[#FAF8F5]'">
          GARANTÍAS ({{ sellerDisputes.length }})
        </button>
        <button type="button"
                (click)="activeTab = 'store'"
                class="px-5 py-3.5 border-r border-[#C8C3B8] whitespace-nowrap transition"
                [ngClass]="activeTab === 'store' ? 'bg-[#141413] text-white' : 'text-[#141413] hover:bg-[#FAF8F5]'">
          FICHA COMERCIAL
        </button>
      </div>
    </div>

    <div class="max-w-7xl mx-auto px-4 sm:px-6 py-8 no-print">

      <!-- ==================================================== -->
      <!-- MÓDULO: LIBRO MAYOR & LIQUIDACIONES                  -->
      <!-- ==================================================== -->
      <div *ngIf="activeTab === 'dashboard'" class="space-y-6 animate-fade-in">
        <!-- Celdas Financieras Estructurales -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-2 border-[#141413] bg-[#FAF8F5] divide-y sm:divide-y-0 sm:divide-x divide-[#141413] font-mono">
          <div class="p-5">
            <div class="text-[10px] font-bold text-[#52504A]">VENTAS BRUTAS ACUMULADAS</div>
            <div class="text-2xl font-bold text-[#141413] mt-1">\${{ (dashboard?.gross_sales || 0) | number:'1.2-2' }}</div>
            <div class="text-[11px] text-[#52504A] mt-1">{{ dashboard?.total_orders || sellerOrders.length }} órdenes procesadas</div>
          </div>
          <div class="p-5">
            <div class="text-[10px] font-bold text-[#52504A]">COMISIÓN MARKETPLACE (10%)</div>
            <div class="text-2xl font-bold text-[#C82020] mt-1">-\${{ (dashboard?.marketplace_commission || 0) | number:'1.2-2' }}</div>
            <div class="text-[11px] text-[#52504A] mt-1">Retención operativa</div>
          </div>
          <div class="p-5">
            <div class="text-[10px] font-bold text-[#146C32]">INGRESO LÍQUIDO DEVENGADO</div>
            <div class="text-2xl font-bold text-[#146C32] mt-1">\${{ (dashboard?.net_earnings || 0) | number:'1.2-2' }}</div>
            <div class="text-[11px] text-[#52504A] mt-1">Libre de cargo</div>
          </div>
          <div class="p-5 bg-[#141413] text-white">
            <div class="text-[10px] font-bold text-[#C8C3B8]">SALDO DISPONIBLE PARA RETIRO</div>
            <div class="text-2xl font-bold text-white mt-1">\${{ (dashboard?.available_balance || 0) | number:'1.2-2' }}</div>
            <div class="text-[11px] text-[#C8C3B8] mt-1">Liquidación inmediata</div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <!-- Alertas de Stock Crítico -->
          <div class="lg:col-span-6 tech-sheet">
            <div class="px-5 py-3 bg-[#141413] text-white font-mono text-xs font-bold flex justify-between">
              <span>ALERTAS DE REPOSICIÓN DE BODEGA</span>
              <span class="text-[#C82020]">CRÍTICO</span>
            </div>
            <div class="p-5 space-y-2.5">
              <div *ngFor="let low of (dashboard?.low_stock_parts || [])"
                   class="p-3 bg-[#F2EFE9] border border-[#141413] flex items-center justify-between font-mono text-xs">
                <div>
                  <div class="font-bold text-[#141413]">{{ low.name }}</div>
                  <div class="text-[11px] text-[#52504A]">SKU: {{ low.sku }} // OEM: {{ low.oem_number }}</div>
                </div>
                <div class="flex items-center gap-2">
                  <span class="px-2 py-0.5 bg-[#FDE8E8] border border-[#C82020] text-[#C82020] font-bold">
                    {{ low.stock }} UN.
                  </span>
                  <button type="button"
                          (click)="quickRestock(low)"
                          class="px-2.5 py-1 bg-[#141413] text-white font-bold hover:bg-[#C82020]">
                    +10 UN.
                  </button>
                </div>
              </div>
              <div *ngIf="!dashboard?.low_stock_parts?.length" class="py-8 text-center font-mono text-xs text-[#146C32] font-bold">
                TODOS LOS ÍTEMS SOBRE EL UMBRAL MÍNIMO DE SEGURIDAD.
              </div>
            </div>
          </div>

          <!-- Solicitud de Liquidación Bancaria -->
          <div class="lg:col-span-6 tech-sheet">
            <div class="px-5 py-3 bg-[#141413] text-white font-mono text-xs font-bold">
              SOLICITUD DE TRANSFERENCIA DE FONDOS (PAYOUT)
            </div>
            <div class="p-5 space-y-4 font-mono text-xs">
              <form (ngSubmit)="submitPayout()" class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label class="block text-[10px] font-bold text-[#52504A] mb-1">MONTO (USD)</label>
                  <input type="number" [(ngModel)]="payoutForm.amount" name="pay_amount" min="10" required
                         class="w-full px-3 py-2 bg-white border border-[#141413] font-bold">
                </div>
                <div class="sm:col-span-2">
                  <label class="block text-[10px] font-bold text-[#52504A] mb-1">CUENTA BANCARIA DESTINO</label>
                  <input type="text" [(ngModel)]="payoutForm.bank_info" name="bank_info" required
                         class="w-full px-3 py-2 bg-white border border-[#141413]">
                </div>
                <button type="submit" class="sm:col-span-3 py-2.5 bg-[#C82020] hover:bg-[#9E1616] text-white font-bold border border-[#141413]">
                  EJECUTAR LIQUIDACIÓN DE SALDO
                </button>
              </form>

              <div class="border-t border-[#C8C3B8] pt-3 space-y-1.5">
                <div class="text-[10px] font-bold text-[#52504A]">HISTORIAL DE RETIROS</div>
                <div *ngFor="let p of (dashboard?.payouts || [])" class="flex justify-between p-2 bg-[#F2EFE9] border border-[#C8C3B8]">
                  <span class="font-bold">\${{ p.amount | number:'1.2-2' }} &mdash; {{ p.bank_info }}</span>
                  <span class="text-[#146C32] font-bold">{{ p.status }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ==================================================== -->
      <!-- MÓDULO: CATÁLOGO OEM & CONTROL DE EXISTENCIAS        -->
      <!-- ==================================================== -->
      <div *ngIf="activeTab === 'inventory'" class="tech-sheet overflow-hidden animate-fade-in">
        <div class="px-5 py-3 bg-[#141413] text-white flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
          <span class="font-bold">PLANILLA DE CONTROL DE INVENTARIO OEM ({{ sellerParts.length }} REFERENCIAS)</span>
          <button type="button" (click)="openNewPartModal()" class="px-3 py-1 bg-[#C82020] text-white font-bold">
            + NUEVA FICHA OEM
          </button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse font-mono text-xs">
            <thead>
              <tr class="bg-[#E6E2D8] border-b border-[#141413] text-[#141413]">
                <th class="p-3 border-r border-[#C8C3B8]">COMPONENTE</th>
                <th class="p-3 border-r border-[#C8C3B8]">CÓDIGO OEM / SKU</th>
                <th class="p-3 border-r border-[#C8C3B8]">NORMA</th>
                <th class="p-3 border-r border-[#C8C3B8]">VALOR USD</th>
                <th class="p-3 border-r border-[#C8C3B8]">STOCK</th>
                <th class="p-3 border-r border-[#C8C3B8]">ESTADO</th>
                <th class="p-3 text-right">OPERACIONES</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#C8C3B8]">
              <tr *ngFor="let p of sellerParts" class="hover:bg-[#F2EFE9]">
                <td class="p-3 border-r border-[#C8C3B8]">
                  <div class="font-sans font-bold text-[#141413]">{{ p.name }}</div>
                  <div class="text-[10px] text-[#52504A]">{{ p.brand }} // {{ p.category_name }}</div>
                </td>
                <td class="p-3 border-r border-[#C8C3B8]">
                  <div class="font-bold text-[#141413]">{{ p.oem_number }}</div>
                  <div class="text-[10px] text-[#52504A]">{{ p.sku }}</div>
                </td>
                <td class="p-3 border-r border-[#C8C3B8] font-bold">{{ p.condition_type }}</td>
                <td class="p-3 border-r border-[#C8C3B8]">
                  <input type="number" [(ngModel)]="p.price" class="w-24 px-2 py-1 bg-white border border-[#141413] font-bold">
                </td>
                <td class="p-3 border-r border-[#C8C3B8]">
                  <input type="number" [(ngModel)]="p.stock" class="w-20 px-2 py-1 bg-white border border-[#141413] font-bold">
                </td>
                <td class="p-3 border-r border-[#C8C3B8]">
                  <button type="button" (click)="togglePartStatus(p)"
                          class="px-2 py-0.5 font-bold border border-[#141413]"
                          [ngClass]="p.status === 'ACTIVE' ? 'bg-[#E6F4EA] text-[#146C32]' : 'bg-[#E6E2D8] text-[#52504A]'">
                    {{ p.status || 'ACTIVE' }}
                  </button>
                </td>
                <td class="p-3 text-right space-x-1">
                  <button type="button" (click)="saveQuickRow(p)" title="Guardar stock y precio"
                          class="px-2.5 py-1 bg-[#146C32] text-white font-bold">
                    GUARDAR
                  </button>
                  <button type="button" (click)="openEditPartModal(p)" title="Editar ficha"
                          class="px-2.5 py-1 bg-[#141413] text-white font-bold">
                    FICHA
                  </button>
                  <button type="button" (click)="deletePart(p.id)" title="Pausar/Eliminar"
                          class="px-2 py-1 bg-[#C82020] text-white font-bold">
                    <i class="fa-solid fa-trash-can"></i>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- ==================================================== -->
      <!-- MÓDULO: ÓRDENES DE DESPACHO & PACKING SLIP           -->
      <!-- ==================================================== -->
      <div *ngIf="activeTab === 'orders'" class="space-y-4 animate-fade-in">
        <div *ngFor="let item of sellerOrders" class="tech-sheet p-5 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#C8C3B8] font-mono text-xs">
            <div>
              <span class="px-2 py-0.5 bg-[#141413] text-white font-bold">{{ item.order_number }}</span>
              <span class="ml-3 font-bold text-[#141413]">{{ item.part_name }} (x{{ item.quantity }} un.)</span>
              <span class="ml-2 text-[#52504A]">// OEM {{ item.oem_number }}</span>
            </div>
            <div class="font-bold text-[#146C32]">
              NETO VENDEDOR: \${{ item.seller_net_amount | number:'1.2-2' }}
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end font-mono text-xs">
            <div class="lg:col-span-3">
              <div class="text-[10px] text-[#52504A] font-bold">DESTINATARIO</div>
              <div class="font-bold text-[#141413]">{{ item.buyer_name }}</div>
              <div class="text-[#52504A]">{{ item.shipping_address?.street }}, {{ item.shipping_address?.city }}</div>
            </div>
            <div class="lg:col-span-2">
              <label class="block text-[10px] font-bold text-[#52504A] mb-1">ESTADO LOGÍSTICO</label>
              <select [(ngModel)]="item.item_status" class="w-full px-2.5 py-2 bg-white border border-[#141413] font-bold">
                <option value="PAID">PAID (Pagado)</option>
                <option value="PREPARING">PREPARING (En Bodega)</option>
                <option value="SHIPPED">SHIPPED (Despachado)</option>
                <option value="IN_TRANSIT">IN_TRANSIT (En Ruta)</option>
                <option value="DELIVERED">DELIVERED (Entregado)</option>
              </select>
            </div>
            <div class="lg:col-span-2">
              <label class="block text-[10px] font-bold text-[#52504A] mb-1">COURIER</label>
              <input type="text" [(ngModel)]="item.carrier_name" placeholder="Chilexpress / Starken"
                     class="w-full px-2.5 py-2 bg-white border border-[#141413]">
            </div>
            <div class="lg:col-span-2">
              <label class="block text-[10px] font-bold text-[#52504A] mb-1">N° GUÍA / TRACKING</label>
              <input type="text" [(ngModel)]="item.tracking_number" placeholder="CHX-998811"
                     class="w-full px-2.5 py-2 bg-white border border-[#141413]">
            </div>
            <div class="lg:col-span-3 flex gap-2">
              <button type="button" (click)="saveShipment(item)"
                      class="flex-1 py-2 bg-[#C82020] text-white font-bold border border-[#141413]">
                ACTUALIZAR
              </button>
              <button type="button" (click)="selectedPackingSlip = item"
                      class="px-3 py-2 bg-[#141413] text-white font-bold"
                      title="Imprimir Etiqueta Logística">
                <i class="fa-solid fa-barcode"></i> ETIQUETA
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- ==================================================== -->
      <!-- MÓDULO: CONSULTAS TÉCNICAS PRE-VENTA                 -->
      <!-- ==================================================== -->
      <div *ngIf="activeTab === 'questions'" class="space-y-4 animate-fade-in">
        <div *ngFor="let q of sellerQuestions" class="tech-sheet p-5 space-y-3 font-mono text-xs">
          <div class="flex justify-between border-b border-[#C8C3B8] pb-2">
            <span class="font-bold text-[#141413]">PIEZA: {{ q.part_name }} (OEM: {{ q.oem_number }})</span>
            <span class="font-bold" [ngClass]="q.answer_text ? 'text-[#146C32]' : 'text-[#C82020]'">
              {{ q.answer_text ? '[RESPONDIDA]' : '[PENDIENTE DE RESPUESTA]' }}
            </span>
          </div>
          <p class="font-sans text-sm text-[#141413] font-medium">"{{ q.question_text }}" &mdash; {{ q.buyer_name }}</p>
          <div class="flex gap-2">
            <input type="text" [(ngModel)]="q.draftAnswer" placeholder="Escribe la confirmación de calce o referencia técnica..."
                   class="flex-1 px-3 py-2 bg-white border border-[#141413]">
            <button type="button" (click)="submitAnswer(q)" class="px-4 py-2 bg-[#141413] text-white font-bold">
              RESPONDER
            </button>
          </div>
        </div>
      </div>

      <!-- ==================================================== -->
      <!-- MÓDULO: EXPEDIENTES DE GARANTÍA DEL VENDEDOR         -->
      <!-- ==================================================== -->
      <div *ngIf="activeTab === 'disputes'" class="space-y-4 animate-fade-in">
        <div *ngFor="let d of sellerDisputes" class="tech-sheet p-5 space-y-3 text-xs font-mono">
          <div class="flex justify-between border-b border-[#C8C3B8] pb-2">
            <span class="font-bold text-[#C82020]">CASO #{{ d.id }} // {{ d.order_number }} &mdash; {{ d.part_name }}</span>
            <span class="px-2 py-0.5 bg-[#141413] text-white font-bold">{{ d.status }}</span>
          </div>
          <p class="font-sans text-[#141413]"><strong>Motivo:</strong> {{ d.reason }} &mdash; {{ d.description }}</p>

          <div *ngIf="d.status === 'OPEN' || d.status === 'SELLER_RESPONDED'" class="space-y-2 pt-2">
            <textarea [(ngModel)]="d.draftResponse" rows="2" placeholder="Ingresa el informe técnico de bodega..."
                      class="w-full p-2.5 bg-white border border-[#141413]"></textarea>
            <div class="flex gap-2">
              <button type="button" (click)="respondSellerDispute(d, false)" class="px-4 py-2 bg-[#141413] text-white font-bold">
                ENVIAR DESCARGO TÉCNICO
              </button>
              <button type="button" (click)="respondSellerDispute(d, true)" class="px-4 py-2 bg-[#146C32] text-white font-bold">
                ACEPTAR GARANTÍA Y REEMBOLSAR
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- ==================================================== -->
      <!-- MÓDULO: FICHA COMERCIAL DE LA TIENDA                 -->
      <!-- ==================================================== -->
      <div *ngIf="activeTab === 'store'" class="max-w-2xl tech-sheet p-6 space-y-4 animate-fade-in">
        <div class="font-mono text-xs font-bold text-[#141413] border-b border-[#141413] pb-2">
          CONFIGURACIÓN DE CASA DE REPUESTOS Y POLÍTICA DE GARANTÍA
        </div>
        <form (ngSubmit)="saveStoreProfile()" class="space-y-3 font-mono text-xs">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-[10px] font-bold text-[#52504A] mb-1">NOMBRE COMERCIAL</label>
              <input type="text" [(ngModel)]="storeForm.shop_name" name="s_shop" class="w-full px-3 py-2 bg-white border border-[#141413]">
            </div>
            <div>
              <label class="block text-[10px] font-bold text-[#52504A] mb-1">RUT EMPRESA</label>
              <input type="text" [(ngModel)]="storeForm.tax_id" name="s_tax" class="w-full px-3 py-2 bg-white border border-[#141413]">
            </div>
          </div>
          <div>
            <label class="block text-[10px] font-bold text-[#52504A] mb-1">POLÍTICA OFICIAL DE GARANTÍA TÉCNICA</label>
            <textarea [(ngModel)]="storeForm.warranty_policy" name="s_warr" rows="3" class="w-full p-3 bg-white border border-[#141413]"></textarea>
          </div>
          <button type="submit" class="px-6 py-2.5 bg-[#C82020] text-white font-bold border border-[#141413]">
            GUARDAR FICHA COMERCIAL
          </button>
        </form>
      </div>
    </div>

    <!-- MODAL: CREAR / EDITAR FICHA TÉCNICA DE REPUESTO -->
    <div *ngIf="partModalOpen" class="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto no-print">
      <div class="bg-[#FAF8F5] border-2 border-[#141413] shadow-[8px_8px_0px_#141413] max-w-3xl w-full overflow-hidden my-8">
        <div class="bg-[#141413] text-white px-6 py-3.5 flex items-center justify-between font-mono text-xs font-bold">
          <span>{{ editingPartId ? 'EDITAR FICHA TÉCNICA OEM' : 'NUEVA FICHA TÉCNICA DE REPUESTO' }}</span>
          <button type="button" (click)="partModalOpen = false"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <form (ngSubmit)="submitPartForm()" class="p-6 space-y-4 text-xs font-mono max-h-[82vh] overflow-y-auto">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="sm:col-span-2">
              <label class="block text-[10px] font-bold text-[#52504A] mb-1">DENOMINACIÓN TÉCNICA DEL COMPONENTE *</label>
              <input type="text" [(ngModel)]="partForm.name" name="pf_name" required class="w-full px-3 py-2 bg-white border border-[#141413]">
            </div>
            <div>
              <label class="block text-[10px] font-bold text-[#52504A] mb-1">GRUPO / SISTEMA *</label>
              <select [(ngModel)]="partForm.category_id" name="pf_cat" class="w-full px-3 py-2 bg-white border border-[#141413]">
                <option *ngFor="let c of categories" [ngValue]="c.id">{{ c.name }}</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-bold text-[#52504A] mb-1">CÓDIGO OEM *</label>
              <input type="text" [(ngModel)]="partForm.oem_number" name="pf_oem" required class="w-full px-3 py-2 bg-white border border-[#141413]">
            </div>
            <div>
              <label class="block text-[10px] font-bold text-[#52504A] mb-1">SKU INTERNO *</label>
              <input type="text" [(ngModel)]="partForm.sku" name="pf_sku" required class="w-full px-3 py-2 bg-white border border-[#141413]">
            </div>
            <div>
              <label class="block text-[10px] font-bold text-[#52504A] mb-1">FABRICANTE *</label>
              <input type="text" [(ngModel)]="partForm.brand" name="pf_brand" required class="w-full px-3 py-2 bg-white border border-[#141413]">
            </div>
            <div>
              <label class="block text-[10px] font-bold text-[#52504A] mb-1">NORMA / CONDICIÓN</label>
              <select [(ngModel)]="partForm.condition_type" name="pf_cond" class="w-full px-3 py-2 bg-white border border-[#141413]">
                <option value="NEW_OEM">Nuevo OEM Genuino</option>
                <option value="NEW_AFTERMARKET">Nuevo Alternativo Homologado</option>
                <option value="USED">Recuperado / Desarme</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-bold text-[#52504A] mb-1">VALOR LISTA (USD) *</label>
              <input type="number" [(ngModel)]="partForm.price" name="pf_price" step="0.01" required class="w-full px-3 py-2 bg-white border border-[#141413]">
            </div>
            <div>
              <label class="block text-[10px] font-bold text-[#52504A] mb-1">STOCK INICIAL *</label>
              <input type="number" [(ngModel)]="partForm.stock" name="pf_stock" required class="w-full px-3 py-2 bg-white border border-[#141413]">
            </div>
          </div>

          <!-- Matriz de Compatibilidad Vehicular -->
          <div class="bg-[#F2EFE9] border border-[#141413] p-4">
            <div class="flex justify-between font-bold mb-2">
              <span>MATRIZ DE COMPATIBILIDAD DE CHASIS (FITMENT)</span>
              <span class="text-[#146C32]">{{ partForm.compatible_vehicle_ids.length }} MODELOS VINCULADOS</span>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
              <label *ngFor="let v of vehicles" class="flex items-center gap-2 p-2 bg-white border border-[#C8C3B8] cursor-pointer">
                <input type="checkbox"
                       [checked]="partForm.compatible_vehicle_ids.includes(v.id)"
                       (change)="toggleCompatibleVehicle(v.id)"
                       class="accent-[#C82020]">
                <span><strong>{{ v.make }} {{ v.model }}</strong> ({{ v.year_from }}-{{ v.year_to }}) {{ v.engine }}</span>
              </label>
            </div>
          </div>

          <div class="flex justify-end gap-2 pt-2 border-t border-[#141413]">
            <button type="button" (click)="partModalOpen = false" class="px-4 py-2 border border-[#141413]">CANCELAR</button>
            <button type="submit" class="px-5 py-2 bg-[#C82020] text-white font-bold border border-[#141413]">
              {{ editingPartId ? 'GUARDAR CAMBIOS' : 'PUBLICAR FICHA OEM' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL IMPRIMIBLE: ETIQUETA DE DESPACHO / PACKING SLIP -->
    <div *ngIf="selectedPackingSlip" class="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div class="bg-white border-2 border-[#141413] shadow-[8px_8px_0px_#141413] max-w-lg w-full overflow-hidden printable-area font-mono">
        <div class="bg-[#141413] text-white px-6 py-4 flex items-center justify-between">
          <div>
            <div class="text-[10px] text-[#C82020] font-bold">ETIQUETA LOGÍSTICA DE BODEGA</div>
            <h3 class="text-base font-bold">{{ selectedPackingSlip.order_number }}</h3>
          </div>
          <div class="flex gap-2 no-print">
            <button type="button" (click)="printPackingSlip()" class="px-3 py-1.5 bg-[#C82020] text-white text-xs font-bold">
              IMPRIMIR
            </button>
            <button type="button" (click)="selectedPackingSlip = null" class="px-2.5 py-1.5 bg-[#2E2D2A] text-white text-xs">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>
        </div>

        <div class="p-6 space-y-4 text-xs">
          <div class="border-2 border-[#141413] p-4 text-center space-y-2">
            <div class="barcode-strip w-full"></div>
            <div class="text-base font-bold tracking-widest text-[#141413]">
              *{{ selectedPackingSlip.tracking_number || 'TRK-PENDING-2026' }}*
            </div>
            <div class="text-[11px] text-[#52504A]">
              COURIER: <strong>{{ selectedPackingSlip.carrier_name || 'DESPACHO ESTÁNDAR AUTOPARTS' }}</strong>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="p-3 bg-[#F2EFE9] border border-[#141413]">
              <div class="text-[10px] text-[#52504A] font-bold">ORIGEN (BODEGA)</div>
              <div class="font-bold text-[#141413]">{{ currentUser?.shop_name || 'Repuestos ProMotor' }}</div>
              <div>{{ currentUser?.city || 'Santiago' }}</div>
            </div>
            <div class="p-3 bg-[#F2EFE9] border border-[#141413]">
              <div class="text-[10px] text-[#52504A] font-bold">DESTINO (CLIENTE)</div>
              <div class="font-bold text-[#141413]">{{ selectedPackingSlip.buyer_name }}</div>
              <div>{{ selectedPackingSlip.shipping_address?.street }}, {{ selectedPackingSlip.shipping_address?.city }}</div>
            </div>
          </div>

          <div class="p-3 bg-[#141413] text-white flex justify-between items-center font-bold">
            <span>{{ selectedPackingSlip.part_name }} (OEM: {{ selectedPackingSlip.oem_number }})</span>
            <span class="px-2 py-0.5 bg-[#C82020]">CANT: x{{ selectedPackingSlip.quantity }}</span>
          </div>
        </div>
      </div>
    </div>
  `
})
export class SellerPanelComponent implements OnInit {
  activeTab: 'dashboard' | 'inventory' | 'orders' | 'questions' | 'disputes' | 'store' = 'dashboard';

  currentUser: User | null = null;
  dashboard: any = null;
  sellerParts: Part[] = [];
  sellerOrders: any[] = [];
  sellerQuestions: any[] = [];
  sellerDisputes: any[] = [];
  categories: Category[] = [];
  vehicles: Vehicle[] = [];

  payoutForm = {
    amount: 150,
    bank_info: 'Banco de Chile - Cta Cte N° 00-192-83746-09 (Repuestos ProMotor SpA)'
  };

  storeForm = {
    name: '',
    shop_name: '',
    tax_id: '',
    phone: '',
    city: '',
    warranty_policy: ''
  };

  partModalOpen = false;
  editingPartId: number | null = null;
  partForm: any = {
    name: '',
    category_id: 1,
    oem_number: '',
    sku: '',
    brand: '',
    condition_type: 'NEW_OEM',
    price: 95,
    discount_percent: 0,
    stock: 10,
    min_stock_alert: 3,
    warranty_months: 12,
    weight_kg: 2.5,
    dimensions: '25x20x15 cm',
    image_url: '/assets/parts/sin-imagen.svg',
    description: '',
    compatible_vehicle_ids: [1]
  };

  selectedPackingSlip: any = null;

  constructor(public api: ApiService) {}

  ngOnInit(): void {
    this.api.getCategories().subscribe(c => (this.categories = c));
    this.api.getVehicles().subscribe(v => (this.vehicles = v));

    this.api.currentUser$.subscribe(u => {
      this.currentUser = u;
      if (u) {
        this.storeForm = {
          name: u.name || '',
          shop_name: u.shop_name || '',
          tax_id: u.tax_id || '',
          phone: u.phone || '',
          city: u.city || '',
          warranty_policy: u.warranty_policy || ''
        };
        if (u.role === 'SELLER' || u.role === 'ADMIN') {
          this.loadAllSellerData();
        }
      }
    });
  }

  switchToSellerDemo(): void {
    this.api.login({ email: 'vendedor@autoparts.com', password: '123456' }).subscribe({
      next: () => {
        this.api.showToast('Modo Vendedor Activo', 'Has ingresado como Carlos Mendoza (ProMotor)', 'success');
        this.loadAllSellerData();
      }
    });
  }

  loadAllSellerData(): void {
    this.api.getSellerDashboard().subscribe({
      next: (res) => (this.dashboard = this.api.extractObject(res, ['dashboard', 'data'])),
      error: () => {}
    });
    this.api.getSellerParts().subscribe({
      next: (parts) => (this.sellerParts = parts),
      error: () => {}
    });
    this.api.getSellerOrders().subscribe({
      next: (orders) => (this.sellerOrders = orders),
      error: () => {}
    });
    this.api.getSellerQuestions().subscribe({
      next: (qs) => (this.sellerQuestions = qs.map(q => ({ ...q, draftAnswer: q.answer_text || '' }))),
      error: () => {}
    });
    this.api.getSellerDisputes().subscribe({
      next: (ds) => (this.sellerDisputes = ds.map(d => ({ ...d, draftResponse: d.seller_response || '' }))),
      error: () => {}
    });
  }

  submitPayout(): void {
    if (this.payoutForm.amount <= 0) return;
    this.api.requestPayout(this.payoutForm).subscribe({
      next: () => {
        this.api.showToast('Retiro Solicitado', `Se procesó la solicitud por $${this.payoutForm.amount}.`, 'success');
        this.loadAllSellerData();
      },
      error: (err) => this.api.showToast('Error en Retiro', err?.error?.message || 'Saldo insuficiente.', 'error')
    });
  }

  quickRestock(item: any): void {
    const newStock = Number(item.stock || 0) + 10;
    this.api.quickUpdatePartStock(item.id, { stock: newStock }).subscribe({
      next: () => {
        this.api.showToast('Stock Repuesto', `Nuevo stock de ${item.sku}: ${newStock} unidades.`, 'success');
        this.loadAllSellerData();
      }
    });
  }

  saveQuickRow(part: Part): void {
    this.api.quickUpdatePartStock(part.id, {
      stock: Number(part.stock),
      price: Number(part.price),
      status: part.status
    }).subscribe({
      next: () => {
        this.api.showToast('Inventario Actualizado', `${part.sku}: Stock ${part.stock} | Precio $${part.price}`, 'success');
        this.loadAllSellerData();
      }
    });
  }

  togglePartStatus(part: Part): void {
    const nextStatus = part.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    this.api.quickUpdatePartStock(part.id, { status: nextStatus }).subscribe({
      next: () => {
        part.status = nextStatus as any;
        this.api.showToast('Estado Actualizado', `La publicación ahora está ${nextStatus}.`, 'info');
      }
    });
  }

  deletePart(id: number): void {
    this.api.deleteSellerPart(id).subscribe({
      next: () => {
        this.api.showToast('Publicación Eliminada / Pausada', 'El catálogo fue actualizado.', 'info');
        this.loadAllSellerData();
      }
    });
  }

  openNewPartModal(): void {
    this.editingPartId = null;
    this.partForm = {
      name: '',
      category_id: this.categories[0]?.id || 1,
      oem_number: '',
      sku: '',
      brand: 'Bosch',
      condition_type: 'NEW_OEM',
      price: 85,
      discount_percent: 5,
      stock: 12,
      min_stock_alert: 3,
      warranty_months: 12,
      weight_kg: 2.0,
      dimensions: '25x20x15 cm',
      image_url: '/assets/parts/sin-imagen.svg',
      description: 'Repuesto técnico con certificación OEM y garantía directa.',
      compatible_vehicle_ids: [1]
    };
    this.partModalOpen = true;
  }

  openEditPartModal(part: any): void {
    this.editingPartId = part.id;
    const compatIds = (part.compatible_vehicles || []).map((v: any) => Number(v.vehicle_id || v.id));
    this.partForm = {
      name: part.name,
      category_id: part.category_id,
      oem_number: part.oem_number,
      sku: part.sku,
      brand: part.brand,
      condition_type: part.condition_type,
      price: part.price,
      discount_percent: part.discount_percent || 0,
      stock: part.stock,
      min_stock_alert: part.min_stock_alert || 3,
      warranty_months: part.warranty_months || 6,
      weight_kg: part.weight_kg || 1.5,
      dimensions: part.dimensions || '25x20x15 cm',
      image_url: part.image_url,
      description: part.description,
      compatible_vehicle_ids: compatIds
    };
    this.partModalOpen = true;
  }

  toggleCompatibleVehicle(vehicleId: number): void {
    const idx = this.partForm.compatible_vehicle_ids.indexOf(vehicleId);
    if (idx >= 0) {
      this.partForm.compatible_vehicle_ids.splice(idx, 1);
    } else {
      this.partForm.compatible_vehicle_ids.push(vehicleId);
    }
  }

  submitPartForm(): void {
    const req$ = this.editingPartId
      ? this.api.updateSellerPart(this.editingPartId, this.partForm)
      : this.api.createSellerPart(this.partForm);

    req$.subscribe({
      next: () => {
        this.partModalOpen = false;
        this.api.showToast('Guardado Exitoso', 'La ficha técnica y sus compatibilidades fueron guardadas.', 'success');
        this.loadAllSellerData();
      },
      error: (err) => this.api.showToast('Error', err?.error?.message || 'Revisa los campos obligatorios.', 'error')
    });
  }

  saveShipment(item: any): void {
    this.api.updateShipmentStatus(item.id, {
      item_status: item.item_status,
      carrier_name: item.carrier_name,
      tracking_number: item.tracking_number
    }).subscribe({
      next: () => {
        this.api.showToast('Despacho Actualizado', `Estado de orden ${item.order_number} actualizado a ${item.item_status}.`, 'success');
        this.loadAllSellerData();
      },
      error: (err) => this.api.showToast('Error', err?.error?.message || 'No se pudo actualizar el envío.', 'error')
    });
  }

  printPackingSlip(): void {
    window.print();
  }

  submitAnswer(q: any): void {
    if (!q.draftAnswer?.trim()) return;
    this.api.answerQuestion(q.id, q.draftAnswer.trim()).subscribe({
      next: () => {
        this.api.showToast('Respuesta Publicada', 'El comprador ya puede ver tu respuesta técnica.', 'success');
        this.loadAllSellerData();
      }
    });
  }

  respondSellerDispute(d: any, acceptRefund: boolean): void {
    const responseText = d.draftResponse?.trim() || (acceptRefund ? 'Aceptamos la devolución y reembolso total al comprador.' : 'Enviamos antecedentes técnicos.');
    this.api.respondDispute(d.id, { seller_response: responseText, accept_refund: acceptRefund }).subscribe({
      next: () => {
        this.api.showToast(
          acceptRefund ? 'Reembolso Aprobado' : 'Descargos Enviados',
          acceptRefund ? 'Se reembolsó al comprador.' : 'Tu respuesta quedó registrada en el caso.',
          'success'
        );
        this.loadAllSellerData();
      }
    });
  }

  saveStoreProfile(): void {
    this.api.updateProfile(this.storeForm).subscribe({
      next: () => this.api.showToast('Tienda Actualizada', 'Los datos comerciales y de garantía fueron guardados.', 'success')
    });
  }
}
