import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService, Category, Vehicle, Part, User } from '../../services/api.service';

@Component({
  selector: 'app-admin-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <!-- ENCABEZADO DE AUDITORÍA Y GOBERNANZA CENTRAL -->
    <section class="industrial-grid-bg text-[#FAF8F5] border-b-2 border-[#141413] py-6 px-4 sm:px-6">
      <div class="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div class="font-mono text-[11px] font-bold text-[#C82020] uppercase">
            DIRECCIÓN DE OPERACIONES // AUDITORÍA Y HOMOLOGACIÓN OEM
          </div>
          <h1 class="font-display text-2xl font-bold tracking-tight text-white mt-0.5">
            Consola Central de Gobernanza, Catálogo Maestro y Arbitraje
          </h1>
          <p class="font-mono text-xs text-[#C8C3B8]">
            AUDITOR EN TURNO: {{ currentUser?.name || 'Admin Principal' }} &bull; COMISIÓN VIGENTE: {{ settingsForm.commission_rate }}%
          </p>
        </div>

        <div class="flex items-center gap-3 font-mono text-xs">
          <button *ngIf="currentUser?.role !== 'ADMIN'"
                  type="button"
                  (click)="switchToAdminDemo()"
                  class="px-4 py-2.5 bg-[#C82020] text-white font-bold border border-white/20">
            ACTIVAR MODO ADMINISTRADOR
          </button>
          <button type="button"
                  (click)="newUserModalOpen = true"
                  class="px-4 py-2.5 bg-[#FAF8F5] text-[#141413] font-bold border border-[#141413]">
            + REGISTRAR OPERADOR
          </button>
        </div>
      </div>
    </section>

    <!-- BARRA DE MÓDULOS ADMINISTRATIVOS -->
    <div class="bg-[#E6E2D8] border-b border-[#141413]">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 flex items-stretch overflow-x-auto font-mono text-xs font-bold">
        <button type="button"
                (click)="activeTab = 'dashboard'"
                class="px-5 py-3.5 border-r border-[#C8C3B8] whitespace-nowrap transition"
                [ngClass]="activeTab === 'dashboard' ? 'bg-[#141413] text-white' : 'text-[#141413] hover:bg-[#FAF8F5]'">
          MÉTRICAS & PARÁMETROS
        </button>
        <button type="button"
                (click)="activeTab = 'users'"
                class="px-5 py-3.5 border-r border-[#C8C3B8] whitespace-nowrap transition"
                [ngClass]="activeTab === 'users' ? 'bg-[#141413] text-white' : 'text-[#141413] hover:bg-[#FAF8F5]'">
          OPERADORES & HOMOLOGACIÓN ({{ users.length }})
        </button>
        <button type="button"
                (click)="activeTab = 'catalogs'"
                class="px-5 py-3.5 border-r border-[#C8C3B8] whitespace-nowrap transition"
                [ngClass]="activeTab === 'catalogs' ? 'bg-[#141413] text-white' : 'text-[#141413] hover:bg-[#FAF8F5]'">
          TAXONOMÍA & CHASIS MAESTROS ({{ vehicles.length }})
        </button>
        <button type="button"
                (click)="activeTab = 'moderation'"
                class="px-5 py-3.5 border-r border-[#C8C3B8] whitespace-nowrap transition"
                [ngClass]="activeTab === 'moderation' ? 'bg-[#141413] text-white' : 'text-[#141413] hover:bg-[#FAF8F5]'">
          AUDITORÍA DE FICHAS OEM ({{ allParts.length }})
        </button>
        <button type="button"
                (click)="activeTab = 'disputes'"
                class="px-5 py-3.5 border-r border-[#C8C3B8] whitespace-nowrap transition"
                [ngClass]="activeTab === 'disputes' ? 'bg-[#C82020] text-white' : 'text-[#141413] hover:bg-[#FAF8F5]'">
          TRIBUNAL DE GARANTÍAS ({{ allDisputes.length }})
        </button>
      </div>
    </div>

    <div class="max-w-7xl mx-auto px-4 sm:px-6 py-8">

      <!-- ==================================================== -->
      <!-- MÓDULO: MÉTRICAS & PARÁMETROS FINANCIEROS            -->
      <!-- ==================================================== -->
      <div *ngIf="activeTab === 'dashboard'" class="space-y-6 animate-fade-in">
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-2 border-[#141413] bg-[#FAF8F5] divide-y sm:divide-y-0 sm:divide-x divide-[#141413] font-mono">
          <div class="p-5">
            <div class="text-[10px] font-bold text-[#52504A]">VOLUMEN BRUTO TRANSACCIONADO (GMV)</div>
            <div class="text-2xl font-bold text-[#141413] mt-1">\${{ (dashboard?.total_gmv || 0) | number:'1.2-2' }}</div>
            <div class="text-[11px] text-[#52504A] mt-1">{{ dashboard?.total_orders || allOrders.length }} órdenes facturadas</div>
          </div>
          <div class="p-5">
            <div class="text-[10px] font-bold text-[#146C32]">RECAUDACIÓN POR COMISIONES</div>
            <div class="text-2xl font-bold text-[#146C32] mt-1">\${{ (dashboard?.platform_revenue || 0) | number:'1.2-2' }}</div>
            <div class="text-[11px] text-[#52504A] mt-1">Tasa: {{ settingsForm.commission_rate }}%</div>
          </div>
          <div class="p-5">
            <div class="text-[10px] font-bold text-[#1B365D]">FICHAS OEM EN CATÁLOGO</div>
            <div class="text-2xl font-bold text-[#141413] mt-1">{{ dashboard?.active_parts || allParts.length }}</div>
            <div class="text-[11px] text-[#52504A] mt-1">{{ vehicles.length }} plataformas de chasis</div>
          </div>
          <div class="p-5 bg-[#141413] text-white">
            <div class="text-[10px] font-bold text-[#C82020]">LITIGIOS PENDIENTES DE LAUDO</div>
            <div class="text-2xl font-bold text-white mt-1">{{ dashboard?.open_disputes || 0 }}</div>
            <div class="text-[11px] text-[#C8C3B8] mt-1">{{ dashboard?.pending_sellers?.length || 0 }} proveedores por homologar</div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <!-- Tasas de Plataforma -->
          <div class="lg:col-span-6 tech-sheet">
            <div class="px-5 py-3 bg-[#141413] text-white font-mono text-xs font-bold">
              PARÁMETROS TRIBUTARIOS Y COMERCIALES DEL MARKETPLACE
            </div>
            <form (ngSubmit)="saveSettings()" class="p-5 grid grid-cols-2 gap-4 font-mono text-xs">
              <div>
                <label class="block text-[10px] font-bold text-[#52504A] mb-1">COMISIÓN MARKETPLACE (%)</label>
                <input type="number" [(ngModel)]="settingsForm.commission_rate" name="st_comm" step="0.5"
                       class="w-full px-3 py-2 bg-white border border-[#141413] font-bold">
              </div>
              <div>
                <label class="block text-[10px] font-bold text-[#52504A] mb-1">TARIFA BASE DESPACHO (USD)</label>
                <input type="number" [(ngModel)]="settingsForm.base_shipping_cost" name="st_ship" step="0.5"
                       class="w-full px-3 py-2 bg-white border border-[#141413] font-bold">
              </div>
              <div>
                <label class="block text-[10px] font-bold text-[#52504A] mb-1">IMPUESTO IVA (%)</label>
                <input type="number" [(ngModel)]="settingsForm.tax_rate" name="st_tax"
                       class="w-full px-3 py-2 bg-white border border-[#141413] font-bold">
              </div>
              <div>
                <label class="block text-[10px] font-bold text-[#52504A] mb-1">CORREO DE AUDITORÍA</label>
                <input type="email" [(ngModel)]="settingsForm.support_email" name="st_email"
                       class="w-full px-3 py-2 bg-white border border-[#141413]">
              </div>
              <button type="submit" class="col-span-2 py-2.5 bg-[#141413] hover:bg-[#C82020] text-white font-bold transition">
                ACTUALIZAR PARÁMETROS GLOBALES
              </button>
            </form>
          </div>

          <!-- Solicitudes de Homologación de Proveedores -->
          <div class="lg:col-span-6 tech-sheet">
            <div class="px-5 py-3 bg-[#141413] text-white font-mono text-xs font-bold">
              PROVEEDORES PENDIENTES DE HOMOLOGACIÓN OFICIAL
            </div>
            <div class="p-5 space-y-3 font-mono text-xs">
              <div *ngFor="let s of (dashboard?.pending_sellers || [])"
                   class="p-3 bg-[#F2EFE9] border border-[#141413] flex items-center justify-between gap-3">
                <div>
                  <div class="font-bold text-[#141413]">{{ s.shop_name || s.name }}</div>
                  <div class="text-[11px] text-[#52504A]">{{ s.email }} // RUT: {{ s.tax_id || 'En trámite' }}</div>
                </div>
                <button type="button" (click)="verifySeller(s)"
                        class="px-3 py-1.5 bg-[#146C32] text-white font-bold border border-[#141413]">
                  OTORGAR SELLO OEM
                </button>
              </div>
              <div *ngIf="!dashboard?.pending_sellers?.length" class="py-8 text-center text-[#146C32] font-bold">
                SIN SOLICITUDES DE HOMOLOGACIÓN PENDIENTES.
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ==================================================== -->
      <!-- MÓDULO: OPERADORES & HOMOLOGACIÓN                    -->
      <!-- ==================================================== -->
      <div *ngIf="activeTab === 'users'" class="tech-sheet overflow-hidden animate-fade-in">
        <div class="px-5 py-3 bg-[#141413] text-white flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
          <span class="font-bold">PADRÓN DE OPERADORES REGISTRADOS ({{ users.length }})</span>
          <select [(ngModel)]="userFilterRole" (change)="loadUsers()"
                  class="px-3 py-1 bg-[#2E2D2A] text-white border border-[#52504A]">
            <option value="">Todos los roles</option>
            <option value="BUYER">Compradores (BUYER)</option>
            <option value="SELLER">Proveedores (SELLER)</option>
            <option value="ADMIN">Auditores (ADMIN)</option>
          </select>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse font-mono text-xs">
            <thead>
              <tr class="bg-[#E6E2D8] border-b border-[#141413]">
                <th class="p-3 border-r border-[#C8C3B8]">OPERADOR / RAZÓN SOCIAL</th>
                <th class="p-3 border-r border-[#C8C3B8]">ROL ASIGNADO</th>
                <th class="p-3 border-r border-[#C8C3B8]">HOMOLOGACIÓN OEM</th>
                <th class="p-3 border-r border-[#C8C3B8]">ESTADO</th>
                <th class="p-3 text-right">ACCIONES DE CONTROL</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#C8C3B8]">
              <tr *ngFor="let u of users" class="hover:bg-[#F2EFE9]">
                <td class="p-3 border-r border-[#C8C3B8]">
                  <div class="font-bold text-[#141413]">{{ u.name }}</div>
                  <div class="text-[11px] text-[#52504A]">{{ u.email }} <span *ngIf="u.shop_name">// {{ u.shop_name }}</span></div>
                </td>
                <td class="p-3 border-r border-[#C8C3B8]">
                  <select [(ngModel)]="u.role" (change)="changeUserRole(u)" class="px-2 py-1 bg-white border border-[#141413] font-bold">
                    <option value="BUYER">BUYER</option>
                    <option value="SELLER">SELLER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </td>
                <td class="p-3 border-r border-[#C8C3B8]">
                  <button *ngIf="u.role === 'SELLER'"
                          type="button"
                          (click)="toggleSellerVerified(u)"
                          class="px-2.5 py-1 border border-[#141413] font-bold"
                          [ngClass]="u.verified_seller ? 'bg-[#1B365D] text-white' : 'bg-white text-[#52504A]'">
                    {{ u.verified_seller ? 'HOMOLOGADO' : 'SIN SELLO' }}
                  </button>
                  <span *ngIf="u.role !== 'SELLER'" class="text-[#78756D]">N/A</span>
                </td>
                <td class="p-3 border-r border-[#C8C3B8] font-bold"
                    [ngClass]="u.status === 'ACTIVE' ? 'text-[#146C32]' : 'text-[#C82020]'">
                  {{ u.status }}
                </td>
                <td class="p-3 text-right">
                  <button type="button" (click)="toggleUserSuspend(u)"
                          class="px-3 py-1 border border-[#141413] font-bold"
                          [ngClass]="u.status === 'SUSPENDED' ? 'bg-[#146C32] text-white' : 'bg-[#FDE8E8] text-[#C82020]'">
                    {{ u.status === 'SUSPENDED' ? 'REACTIVAR' : 'SUSPENDER' }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- ==================================================== -->
      <!-- MÓDULO: TAXONOMÍA & CATÁLOGO MAESTRO DE VEHÍCULOS    -->
      <!-- ==================================================== -->
      <div *ngIf="activeTab === 'catalogs'" class="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
        <!-- Grupos Mecánicos (5 cols) -->
        <div class="lg:col-span-5 tech-sheet p-5 space-y-4 font-mono text-xs">
          <div class="font-bold text-[#141413] border-b border-[#141413] pb-2">
            TAXONOMÍA DE GRUPOS MECÁNICOS ({{ categories.length }})
          </div>

          <form (ngSubmit)="saveCategory()" class="space-y-2.5">
            <input type="text" [(ngModel)]="categoryForm.name" name="cat_name" required placeholder="Nombre de Categoría"
                   class="w-full px-3 py-2 bg-white border border-[#141413]">
            <input type="text" [(ngModel)]="categoryForm.description" name="cat_desc" placeholder="Descripción Técnica"
                   class="w-full px-3 py-2 bg-white border border-[#141413]">
            <div class="flex gap-2">
              <button type="submit" class="flex-1 py-2 bg-[#141413] text-white font-bold">
                {{ editingCategoryId ? 'ACTUALIZAR GRUPO' : '+ CREAR GRUPO' }}
              </button>
              <button *ngIf="editingCategoryId" type="button" (click)="resetCategoryForm()" class="px-3 py-2 border border-[#141413]">
                CANCELAR
              </button>
            </div>
          </form>

          <div class="divide-y divide-[#C8C3B8] border border-[#141413]">
            <div *ngFor="let c of categories" class="p-2.5 bg-[#F2EFE9] flex items-center justify-between">
              <div>
                <div class="font-bold text-[#141413]">{{ c.name }}</div>
                <div class="text-[10px] text-[#52504A]">{{ c.description }}</div>
              </div>
              <div class="flex gap-1.5">
                <button type="button" (click)="editCategory(c)" class="px-2 py-1 bg-white border border-[#141413]">EDITAR</button>
                <button type="button" (click)="deleteCategory(c.id)" class="px-2 py-1 bg-[#C82020] text-white">X</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Catálogo Maestro de Vehículos (7 cols) -->
        <div class="lg:col-span-7 tech-sheet p-5 space-y-4 font-mono text-xs">
          <div class="font-bold text-[#141413] border-b border-[#141413] pb-2">
            BASE DE DATOS MAESTRA DE PLATAFORMAS VEHICULARES ({{ vehicles.length }})
          </div>

          <form (ngSubmit)="saveVehicle()" class="grid grid-cols-2 sm:grid-cols-5 gap-2">
            <input type="text" [(ngModel)]="vehicleForm.make" name="v_make" required placeholder="Marca (Toyota)"
                   class="px-2.5 py-2 bg-white border border-[#141413]">
            <input type="text" [(ngModel)]="vehicleForm.model" name="v_model" required placeholder="Modelo (Hilux)"
                   class="px-2.5 py-2 bg-white border border-[#141413]">
            <input type="number" [(ngModel)]="vehicleForm.year_from" name="v_from" required placeholder="Desde"
                   class="px-2.5 py-2 bg-white border border-[#141413]">
            <input type="number" [(ngModel)]="vehicleForm.year_to" name="v_to" required placeholder="Hasta"
                   class="px-2.5 py-2 bg-white border border-[#141413]">
            <input type="text" [(ngModel)]="vehicleForm.engine" name="v_eng" required placeholder="Motor (2.8 GD)"
                   class="col-span-2 sm:col-span-1 px-2.5 py-2 bg-white border border-[#141413]">
            <button type="submit" class="col-span-2 sm:col-span-5 py-2 bg-[#C82020] text-white font-bold border border-[#141413]">
              {{ editingVehicleId ? 'GUARDAR PLATAFORMA VEHICULAR' : '+ INCORPORAR PLATAFORMA AL CATÁLOGO MAESTRO' }}
            </button>
          </form>

          <div class="max-h-96 overflow-y-auto border border-[#141413]">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-[#E6E2D8] border-b border-[#141413]">
                  <th class="p-2 border-r border-[#C8C3B8]">MARCA / MODELO</th>
                  <th class="p-2 border-r border-[#C8C3B8]">AÑOS</th>
                  <th class="p-2 border-r border-[#C8C3B8]">MOTORIZACIÓN</th>
                  <th class="p-2 text-right">ACCIÓN</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#C8C3B8]">
                <tr *ngFor="let v of vehicles">
                  <td class="p-2 font-bold border-r border-[#C8C3B8]">{{ v.make }} {{ v.model }}</td>
                  <td class="p-2 border-r border-[#C8C3B8]">{{ v.year_from }}-{{ v.year_to }}</td>
                  <td class="p-2 text-[#1B365D] font-bold border-r border-[#C8C3B8]">{{ v.engine }}</td>
                  <td class="p-2 text-right space-x-1">
                    <button type="button" (click)="editVehicle(v)" class="px-2 py-0.5 bg-white border border-[#141413]">EDITAR</button>
                    <button type="button" (click)="deleteVehicle(v.id)" class="px-2 py-0.5 bg-[#C82020] text-white">X</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- ==================================================== -->
      <!-- MÓDULO: AUDITORÍA DE FICHAS OEM                      -->
      <!-- ==================================================== -->
      <div *ngIf="activeTab === 'moderation'" class="tech-sheet overflow-hidden animate-fade-in">
        <div class="px-5 py-3 bg-[#141413] text-white font-mono text-xs font-bold">
          AUDITORÍA TÉCNICA DE PUBLICACIONES ({{ allParts.length }})
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse font-mono text-xs">
            <thead>
              <tr class="bg-[#E6E2D8] border-b border-[#141413]">
                <th class="p-3 border-r border-[#C8C3B8]">PIEZA / FABRICANTE</th>
                <th class="p-3 border-r border-[#C8C3B8]">OEM / SKU</th>
                <th class="p-3 border-r border-[#C8C3B8]">PROVEEDOR</th>
                <th class="p-3 border-r border-[#C8C3B8]">VALOR / STOCK</th>
                <th class="p-3 border-r border-[#C8C3B8]">ESTADO</th>
                <th class="p-3 text-right">DICTAMEN</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-[#C8C3B8]">
              <tr *ngFor="let p of allParts">
                <td class="p-3 border-r border-[#C8C3B8] font-bold">{{ p.name }} ({{ p.brand }})</td>
                <td class="p-3 border-r border-[#C8C3B8]">{{ p.oem_number }} // {{ p.sku }}</td>
                <td class="p-3 border-r border-[#C8C3B8]">{{ p.shop_name || p.seller_name }}</td>
                <td class="p-3 border-r border-[#C8C3B8]">\${{ p.price | number:'1.2-2' }} ({{ p.stock }} un.)</td>
                <td class="p-3 border-r border-[#C8C3B8] font-bold">{{ p.status || 'ACTIVE' }}</td>
                <td class="p-3 text-right space-x-1">
                  <button type="button" (click)="moderatePartStatus(p, 'ACTIVE')" class="px-2 py-1 bg-[#146C32] text-white font-bold">ACTIVAR</button>
                  <button type="button" (click)="moderatePartStatus(p, 'PAUSED')" class="px-2 py-1 bg-[#9A4B06] text-white font-bold">PAUSAR</button>
                  <button type="button" (click)="moderatePartStatus(p, 'BANNED')" class="px-2 py-1 bg-[#C82020] text-white font-bold">BLOQUEAR</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- ==================================================== -->
      <!-- MÓDULO: TRIBUNAL DE ARBITRAJE DE GARANTÍAS           -->
      <!-- ==================================================== -->
      <div *ngIf="activeTab === 'disputes'" class="space-y-6 animate-fade-in">
        <div *ngFor="let d of allDisputes" class="tech-sheet p-5 space-y-4 font-mono text-xs">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#141413]">
            <div>
              <span class="px-2 py-0.5 bg-[#C82020] text-white font-bold">EXPEDIENTE #{{ d.id }}</span>
              <span class="ml-2 font-bold text-[#141413]">ORDEN {{ d.order_number }} // {{ d.part_name }} (OEM: {{ d.oem_number }})</span>
            </div>
            <span class="px-2.5 py-1 bg-[#141413] text-white font-bold">{{ d.status }}</span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="p-3 bg-[#F2EFE9] border border-[#C8C3B8]">
              <div class="text-[10px] font-bold text-[#C82020]">ALEGATO DEL COMPRADOR ({{ d.buyer_name }})</div>
              <div class="font-bold mt-1">{{ d.reason }}</div>
              <p class="font-sans mt-1">{{ d.description }}</p>
            </div>
            <div class="p-3 bg-[#F2EFE9] border border-[#C8C3B8]">
              <div class="text-[10px] font-bold text-[#1B365D]">DESCARGO DEL PROVEEDOR ({{ d.shop_name }})</div>
              <p class="font-sans mt-1">{{ d.seller_response || 'Sin respuesta registrada por el proveedor.' }}</p>
            </div>
          </div>

          <div class="p-3 bg-white border border-[#141413] space-y-2.5">
            <label class="block text-[10px] font-bold text-[#52504A]">FUNDAMENTO DEL LAUDO ADMINISTRATIVO:</label>
            <input type="text" [(ngModel)]="d.draftAdminNotes"
                   placeholder="Escribe la resolución técnica..."
                   class="w-full px-3 py-2 bg-[#FAF8F5] border border-[#141413]">
            <div class="flex flex-wrap gap-2">
              <button type="button" (click)="resolveAdminDispute(d, 'RESOLVED_REFUND')"
                      class="px-4 py-2 bg-[#C82020] text-white font-bold border border-[#141413]">
                DICTAMINAR REEMBOLSO AL COMPRADOR (RESOLVED_REFUND)
              </button>
              <button type="button" (click)="resolveAdminDispute(d, 'RESOLVED_RELEASED')"
                      class="px-4 py-2 bg-[#146C32] text-white font-bold border border-[#141413]">
                LIBERAR FONDOS AL VENDEDOR (RESOLVED_RELEASED)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- MODAL: CREAR NUEVO OPERADOR -->
    <div *ngIf="newUserModalOpen" class="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div class="bg-[#FAF8F5] border-2 border-[#141413] shadow-[8px_8px_0px_#141413] max-w-md w-full p-6 space-y-4 font-mono text-xs">
        <div class="flex justify-between border-b border-[#141413] pb-2 font-bold">
          <span>ALTA DE NUEVO OPERADOR EN SISTEMA</span>
          <button type="button" (click)="newUserModalOpen = false"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <form (ngSubmit)="createNewUser()" class="space-y-3">
          <input type="text" [(ngModel)]="newUserForm.name" name="nu_name" required placeholder="Nombre Completo" class="w-full px-3 py-2 bg-white border border-[#141413]">
          <input type="email" [(ngModel)]="newUserForm.email" name="nu_email" required placeholder="Correo Electrónico" class="w-full px-3 py-2 bg-white border border-[#141413]">
          <input type="password" [(ngModel)]="newUserForm.password" name="nu_pass" required placeholder="Contraseña" class="w-full px-3 py-2 bg-white border border-[#141413]">
          <select [(ngModel)]="newUserForm.role" name="nu_role" class="w-full px-3 py-2 bg-white border border-[#141413] font-bold">
            <option value="BUYER">BUYER (Comprador)</option>
            <option value="SELLER">SELLER (Proveedor)</option>
            <option value="ADMIN">ADMIN (Auditor)</option>
          </select>
          <input *ngIf="newUserForm.role === 'SELLER'" type="text" [(ngModel)]="newUserForm.shop_name" name="nu_shop" placeholder="Razón Social / Tienda" class="w-full px-3 py-2 bg-white border border-[#141413]">
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" (click)="newUserModalOpen = false" class="px-4 py-2 border border-[#141413]">CANCELAR</button>
            <button type="submit" class="px-4 py-2 bg-[#C82020] text-white font-bold border border-[#141413]">REGISTRAR</button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class AdminPanelComponent implements OnInit {
  activeTab: 'dashboard' | 'users' | 'catalogs' | 'moderation' | 'disputes' = 'dashboard';

  currentUser: User | null = null;
  dashboard: any = null;
  users: any[] = [];
  categories: Category[] = [];
  vehicles: Vehicle[] = [];
  allParts: Part[] = [];
  allDisputes: any[] = [];
  allOrders: any[] = [];

  userFilterRole = '';

  settingsForm = {
    commission_rate: 10,
    base_shipping_cost: 15,
    tax_rate: 19,
    support_email: 'soporte@autopartsmvp.com'
  };

  newUserModalOpen = false;
  newUserForm = {
    name: '',
    email: '',
    password: '123456',
    role: 'SELLER',
    shop_name: '',
    city: 'Santiago'
  };

  editingCategoryId: number | null = null;
  categoryForm = { name: '', description: '', icon: 'cog' };

  editingVehicleId: number | null = null;
  vehicleForm = { make: '', model: '', year_from: 2018, year_to: 2024, engine: '' };

  constructor(public api: ApiService) {}

  ngOnInit(): void {
    this.api.currentUser$.subscribe(u => {
      this.currentUser = u;
      if (u && u.role === 'ADMIN') {
        this.loadAllAdminData();
      }
    });
    this.loadCatalogs();
  }

  switchToAdminDemo(): void {
    this.api.login({ email: 'admin@autoparts.com', password: '123456' }).subscribe({
      next: () => {
        this.api.showToast('Modo Administrador Activo', 'Has ingresado como Admin Principal.', 'success');
        this.loadAllAdminData();
      }
    });
  }

  loadAllAdminData(): void {
    this.api.getAdminDashboard().subscribe({
      next: (res) => {
        const d = this.api.extractObject(res, ['dashboard', 'data']);
        this.dashboard = d;
        if (d.commission_rate !== undefined) {
          this.settingsForm = {
            commission_rate: Number(d.commission_rate),
            base_shipping_cost: Number(d.base_shipping_cost),
            tax_rate: Number(d.tax_rate),
            support_email: d.support_email || 'soporte@autopartsmvp.com'
          };
        }
      },
      error: () => {}
    });
    this.loadUsers();
    this.loadCatalogs();
    this.api.getAdminParts().subscribe({ next: (p) => (this.allParts = p), error: () => {} });
    this.api.getAdminDisputes().subscribe({
      next: (ds) => (this.allDisputes = ds.map(d => ({ ...d, draftAdminNotes: d.admin_resolution_notes || '' }))),
      error: () => {}
    });
    this.api.getAdminOrders().subscribe({ next: (o) => (this.allOrders = o), error: () => {} });
  }

  loadUsers(): void {
    this.api.getAdminUsers({ role: this.userFilterRole }).subscribe({
      next: (u) => (this.users = u),
      error: () => {}
    });
  }

  loadCatalogs(): void {
    this.api.getCategories().subscribe({ next: (c) => (this.categories = c), error: () => {} });
    this.api.getVehicles().subscribe({ next: (v) => (this.vehicles = v), error: () => {} });
  }

  saveSettings(): void {
    this.api.updatePlatformSettings(this.settingsForm).subscribe({
      next: () => {
        this.api.showToast('Configuración Guardada', 'Las tasas y comisiones fueron actualizadas.', 'success');
        this.loadAllAdminData();
      }
    });
  }

  verifySeller(user: any): void {
    this.api.updateAdminUserStatus(user.id, { status: 'ACTIVE', verified_seller: true }).subscribe({
      next: () => {
        this.api.showToast('Vendedor Verificado', `${user.shop_name || user.name} ahora tiene sello oficial.`, 'success');
        this.loadAllAdminData();
      }
    });
  }

  toggleSellerVerified(user: any): void {
    const nextVal = !user.verified_seller;
    this.api.updateAdminUserStatus(user.id, { verified_seller: nextVal, status: 'ACTIVE' }).subscribe({
      next: () => {
        user.verified_seller = nextVal;
        user.status = 'ACTIVE';
        this.api.showToast('Verificación Actualizada', `${user.name}: ${nextVal ? 'Verificado' : 'Sin verificar'}`, 'info');
      }
    });
  }

  toggleUserSuspend(user: any): void {
    const nextStatus = user.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    this.api.updateAdminUserStatus(user.id, { status: nextStatus }).subscribe({
      next: () => {
        user.status = nextStatus;
        this.api.showToast('Estado de Cuenta', `Usuario ${user.name} ahora está ${nextStatus}.`, 'info');
      }
    });
  }

  changeUserRole(user: any): void {
    this.api.updateAdminUserStatus(user.id, { role: user.role }).subscribe({
      next: () => this.api.showToast('Rol Actualizado', `${user.name} ahora tiene rol ${user.role}.`, 'success')
    });
  }

  createNewUser(): void {
    this.api.createAdminUser(this.newUserForm).subscribe({
      next: () => {
        this.newUserModalOpen = false;
        this.api.showToast('Usuario Creado', 'El nuevo usuario fue registrado.', 'success');
        this.loadUsers();
      },
      error: (err) => this.api.showToast('Error', err?.error?.message || 'No se pudo crear.', 'error')
    });
  }

  saveCategory(): void {
    if (!this.categoryForm.name.trim()) return;
    const req$ = this.editingCategoryId
      ? this.api.updateCategory(this.editingCategoryId, this.categoryForm)
      : this.api.createCategory(this.categoryForm);

    req$.subscribe({
      next: () => {
        this.api.showToast('Categoría Guardada', 'Taxonomía de repuestos actualizada.', 'success');
        this.resetCategoryForm();
        this.loadCatalogs();
      }
    });
  }

  editCategory(c: Category): void {
    this.editingCategoryId = c.id;
    this.categoryForm = { name: c.name, description: c.description || '', icon: c.icon || 'cog' };
  }

  resetCategoryForm(): void {
    this.editingCategoryId = null;
    this.categoryForm = { name: '', description: '', icon: 'cog' };
  }

  deleteCategory(id: number): void {
    this.api.deleteCategory(id).subscribe({
      next: () => {
        this.api.showToast('Categoría Eliminada', 'Se actualizó el listado de categorías.', 'info');
        this.loadCatalogs();
      }
    });
  }

  saveVehicle(): void {
    if (!this.vehicleForm.make.trim() || !this.vehicleForm.model.trim()) return;
    const req$ = this.editingVehicleId
      ? this.api.updateVehicle(this.editingVehicleId, this.vehicleForm)
      : this.api.createVehicle(this.vehicleForm);

    req$.subscribe({
      next: () => {
        this.api.showToast('Vehículo Guardado', 'Catálogo maestro de vehículos actualizado.', 'success');
        this.resetVehicleForm();
        this.loadCatalogs();
      }
    });
  }

  editVehicle(v: Vehicle): void {
    this.editingVehicleId = v.id;
    this.vehicleForm = {
      make: v.make,
      model: v.model,
      year_from: v.year_from,
      year_to: v.year_to,
      engine: v.engine
    };
  }

  resetVehicleForm(): void {
    this.editingVehicleId = null;
    this.vehicleForm = { make: '', model: '', year_from: 2018, year_to: 2024, engine: '' };
  }

  deleteVehicle(id: number): void {
    this.api.deleteVehicle(id).subscribe({
      next: () => {
        this.api.showToast('Vehículo Eliminado', 'Se eliminó del catálogo maestro.', 'info');
        this.loadCatalogs();
      }
    });
  }

  moderatePartStatus(part: Part, status: 'ACTIVE' | 'PAUSED' | 'BANNED'): void {
    this.api.moderatePart(part.id, { status }).subscribe({
      next: () => {
        part.status = status;
        this.api.showToast('Publicación Moderada', `${part.sku} cambió a estado ${status}.`, 'info');
      }
    });
  }

  resolveAdminDispute(d: any, status: 'RESOLVED_REFUND' | 'RESOLVED_RELEASED'): void {
    const notes =
      d.draftAdminNotes?.trim() ||
      (status === 'RESOLVED_REFUND'
        ? 'Dictamen Administrativo: Se aprueba el reembolso total al comprador.'
        : 'Dictamen Administrativo: Se liberan los fondos a favor del vendedor.');

    this.api.resolveDispute(d.id, { status, admin_resolution_notes: notes }).subscribe({
      next: () => {
        this.api.showToast('Disputa Resuelta', `Caso #${d.id} cerrado con estado ${status}.`, 'success');
        this.loadAllAdminData();
      }
    });
  }
}
