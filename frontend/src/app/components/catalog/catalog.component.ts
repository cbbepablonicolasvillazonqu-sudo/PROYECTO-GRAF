import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService, Part, Category, Vehicle, GarageItem } from '../../services/api.service';

@Component({
  selector: 'app-catalog',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <!-- CONSOLA DE VERIFICACIÓN DE CHASIS / DECODIFICADOR DE FITMENT OEM -->
    <section class="industrial-grid-bg text-[#FAF8F5] border-b-2 border-[#141413] py-6 px-4 sm:px-6">
      <div class="max-w-7xl mx-auto">
        <div class="bg-[#1A1918] border border-[#3D3B37] shadow-[4px_4px_0px_#000000]">
          <!-- Cabecera de la Placa de Chasis -->
          <div class="px-5 py-3 bg-[#141413] border-b border-[#2E2D2A] flex flex-wrap items-center justify-between gap-3">
            <div class="flex items-center gap-3">
              <span class="px-2 py-0.5 bg-[#C82020] text-white font-mono text-[10px] font-bold">
                VIN // OEM LOOKUP
              </span>
              <h1 class="font-display text-base sm:text-lg font-bold tracking-tight text-white">
                Verificador de Compatibilidad Mecánica y Referencia OEM
              </h1>
            </div>

            <div class="flex items-center gap-3">
              <button *ngIf="activeGarage"
                      type="button"
                      (click)="applyGarageVehicle()"
                      class="px-3 py-1 font-mono text-[11px] font-bold border transition flex items-center gap-2"
                      [ngClass]="filters.vehicle_id == activeGarage.vehicle_id
                        ? 'bg-[#146C32] text-white border-[#22C55E]'
                        : 'bg-[#2E2D2A] hover:bg-[#3D3B37] text-[#FAF8F5] border-[#52504A]'">
                <i class="fa-solid fa-car-side" aria-hidden="true"></i>
                <span>Aplicar Garaje: {{ activeGarage.nickname || (activeGarage.make + ' ' + activeGarage.model) }}</span>
              </button>
              <span class="font-mono text-[11px] text-[#9A968C] hidden md:inline">
                INVENTARIO ACTIVO: {{ parts.length }} PIEZAS
              </span>
            </div>
          </div>

          <!-- Cuerpo de Búsqueda Estructural -->
          <div class="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div class="lg:col-span-5">
              <label for="oem-search-input" class="block font-mono text-[11px] font-bold text-[#C8C3B8] mb-1.5">
                NÚMERO DE PARTE OEM / SKU / COMPONENTE
              </label>
              <div class="relative">
                <i class="fa-solid fa-barcode absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9A968C] text-sm" aria-hidden="true"></i>
                <input
                  id="oem-search-input"
                  type="text"
                  [(ngModel)]="filters.search"
                  (keyup.enter)="applyFilters()"
                  placeholder="Ej: 04465-0K360, BRM-HILUX, Brembo, Embrague..."
                  class="w-full pl-10 pr-3 py-2.5 bg-[#141413] border border-[#52504A] text-white font-mono text-sm placeholder-[#78756D] focus:border-[#C82020] focus:outline-none">
              </div>
            </div>

            <div class="lg:col-span-5">
              <label for="vehicle-fitment-select" class="block font-mono text-[11px] font-bold text-[#C8C3B8] mb-1.5">
                PLATAFORMA VEHICULAR (MARCA / MODELO / MOTORIZACIÓN)
              </label>
              <select
                id="vehicle-fitment-select"
                [(ngModel)]="filters.vehicle_id"
                (change)="applyFilters()"
                class="w-full px-3 py-2.5 bg-[#141413] border border-[#52504A] text-white font-mono text-sm focus:border-[#C82020] focus:outline-none">
                <option value="">-- Todas las plataformas registradas --</option>
                <option *ngFor="let v of vehicles" [value]="v.id">
                  {{ v.make }} {{ v.model }} [{{ v.year_from }}-{{ v.year_to }}] // {{ v.engine }}
                </option>
              </select>
            </div>

            <div class="lg:col-span-2 flex gap-2">
              <button
                type="button"
                (click)="applyFilters()"
                class="flex-1 py-2.5 px-4 bg-[#C82020] hover:bg-[#9E1616] text-white font-display font-bold text-sm transition border border-white/15">
                Consultar
              </button>
              <button
                *ngIf="filters.search || filters.vehicle_id || filters.category_id || filters.condition_type || filters.brand"
                type="button"
                (click)="resetFilters()"
                title="Restablecer todos los criterios"
                aria-label="Restablecer filtros"
                class="px-3 py-2.5 bg-[#2E2D2A] hover:bg-[#3D3B37] text-white font-mono text-xs border border-[#52504A]">
                <i class="fa-solid fa-rotate-left"></i>
              </button>
            </div>
          </div>

          <!-- Banda de Confirmación de Fitment -->
          <div *ngIf="getSelectedVehicle() as selVeh"
               class="px-5 py-2.5 bg-[#146C32] text-white border-t border-[#22C55E]/40 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <div class="flex items-center gap-2">
              <i class="fa-solid fa-check-double" aria-hidden="true"></i>
              <span>
                FILTRO DE CHASIS ACTIVO: <strong>{{ selVeh.make }} {{ selVeh.model }} ({{ selVeh.year_from }}-{{ selVeh.year_to }}) &mdash; {{ selVeh.engine }}</strong>
              </span>
            </div>
            <button type="button"
                    (click)="filters.vehicle_id = ''; applyFilters()"
                    class="underline font-bold hover:text-[#E6E2D8]">
              Desactivar filtro de chasis
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- ÍNDICE DE GRUPOS MECÁNICOS (ESTILO MANUAL DE DESPIECE) -->
    <section class="bg-[#E6E2D8] border-b border-[#141413]">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 flex items-stretch overflow-x-auto">
        <button
          type="button"
          (click)="selectCategory('')"
          class="px-4 py-3 font-mono text-xs font-bold whitespace-nowrap border-r border-[#C8C3B8] transition flex items-center gap-2"
          [ngClass]="!filters.category_id
            ? 'bg-[#141413] text-white'
            : 'bg-[#E6E2D8] hover:bg-[#FAF8F5] text-[#141413]'">
          <span>GRP-00 // TODOS LOS SISTEMAS</span>
        </button>

        <button
          *ngFor="let cat of categories; let i = index"
          type="button"
          (click)="selectCategory(cat.id)"
          class="px-4 py-3 font-mono text-xs font-bold whitespace-nowrap border-r border-[#C8C3B8] transition flex items-center gap-2"
          [ngClass]="filters.category_id == cat.id
            ? 'bg-[#141413] text-white'
            : 'bg-[#E6E2D8] hover:bg-[#FAF8F5] text-[#141413]'">
          <span class="text-[#C82020]" [class.text-white]="filters.category_id == cat.id">GRP-0{{ i + 1 }}</span>
          <span>{{ cat.name | uppercase }}</span>
          <span *ngIf="cat.parts_count !== undefined" class="text-[10px] opacity-75">
            [{{ cat.parts_count }}]
          </span>
        </button>
      </div>
    </section>

    <!-- CUERPO DE CATÁLOGO: PARÁMETROS LATERALES + MATRIZ DE FICHAS TÉCNICAS -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">

        <!-- COLUMNA IZQUIERDA: ESPECIFICACIONES DE FILTRADO -->
        <aside class="lg:col-span-3 space-y-5">
          <div class="tech-sheet">
            <div class="px-4 py-3 bg-[#141413] text-white flex items-center justify-between font-mono text-xs">
              <span class="font-bold">PARÁMETROS DE FILTRADO</span>
              <button type="button" (click)="resetFilters()" class="text-[11px] text-[#C8C3B8] hover:text-white underline">
                Reiniciar
              </button>
            </div>

            <div class="p-4 space-y-5 divide-y divide-[#C8C3B8]">
              <!-- Grado / Condición de la Pieza -->
              <div>
                <div class="font-mono text-[11px] font-bold text-[#141413] mb-2.5">NORMA / CONDICIÓN DE PIEZA</div>
                <div class="space-y-2 text-xs">
                  <label class="flex items-center gap-2.5 cursor-pointer">
                    <input type="radio" name="condition_type" value="" [(ngModel)]="filters.condition_type" (change)="applyFilters()" class="accent-[#C82020]">
                    <span class="font-medium text-[#141413]">Todas las normas</span>
                  </label>
                  <label class="flex items-center gap-2.5 cursor-pointer">
                    <input type="radio" name="condition_type" value="NEW_OEM" [(ngModel)]="filters.condition_type" (change)="applyFilters()" class="accent-[#C82020]">
                    <span class="font-mono text-[11px] font-bold text-[#1B365D]">[OEM] Genuino de Fábrica</span>
                  </label>
                  <label class="flex items-center gap-2.5 cursor-pointer">
                    <input type="radio" name="condition_type" value="NEW_AFTERMARKET" [(ngModel)]="filters.condition_type" (change)="applyFilters()" class="accent-[#C82020]">
                    <span class="font-mono text-[11px] font-bold text-[#141413]">[AFT] Alternativo Homologado</span>
                  </label>
                  <label class="flex items-center gap-2.5 cursor-pointer">
                    <input type="radio" name="condition_type" value="USED" [(ngModel)]="filters.condition_type" (change)="applyFilters()" class="accent-[#C82020]">
                    <span class="font-mono text-[11px] font-bold text-[#52504A]">[REC] Recuperado / Desarme</span>
                  </label>
                </div>
              </div>

              <!-- Fabricante -->
              <div class="pt-4">
                <label for="brand-filter-select" class="block font-mono text-[11px] font-bold text-[#141413] mb-2">
                  FABRICANTE DE COMPONENTE
                </label>
                <select id="brand-filter-select"
                        [(ngModel)]="filters.brand"
                        (change)="applyFilters()"
                        class="w-full px-3 py-2 bg-white border border-[#141413] text-xs font-mono font-semibold text-[#141413]">
                  <option value="">Todos los fabricantes</option>
                  <option *ngFor="let b of availableBrands" [value]="b">{{ b }}</option>
                </select>
              </div>

              <!-- Rango de Valor Unitario -->
              <div class="pt-4">
                <div class="font-mono text-[11px] font-bold text-[#141413] mb-2">RANGO DE VALOR (USD)</div>
                <div class="grid grid-cols-2 gap-2">
                  <div>
                    <label for="min-price-input" class="sr-only">Precio mínimo</label>
                    <input id="min-price-input" type="number" [(ngModel)]="filters.min_price" placeholder="Mínimo"
                           class="w-full px-2.5 py-1.5 bg-white border border-[#141413] font-mono text-xs">
                  </div>
                  <div>
                    <label for="max-price-input" class="sr-only">Precio máximo</label>
                    <input id="max-price-input" type="number" [(ngModel)]="filters.max_price" placeholder="Máximo"
                           class="w-full px-2.5 py-1.5 bg-white border border-[#141413] font-mono text-xs">
                  </div>
                </div>
                <button type="button"
                        (click)="applyFilters()"
                        class="mt-2.5 w-full py-2 bg-[#141413] hover:bg-[#2E2D2A] text-white font-mono text-xs font-bold transition">
                  APLICAR RANGO
                </button>
              </div>

              <!-- Ficha de Garaje del Operador -->
              <div class="pt-4">
                <div class="font-mono text-[10px] font-bold text-[#52504A] mb-1">VEHÍCULO EN GARAJE</div>
                <div *ngIf="activeGarage" class="mb-3">
                  <div class="font-display font-bold text-sm text-[#141413]">{{ activeGarage.make }} {{ activeGarage.model }}</div>
                  <div class="font-mono text-[11px] text-[#146C32]" *ngIf="activeGarage.vin">VIN: {{ activeGarage.vin }}</div>
                </div>
                <p *ngIf="!activeGarage" class="text-xs text-[#52504A] mb-3">
                  Registra el número de chasis (VIN) de tu unidad para validar compatibilidad automática.
                </p>
                <a routerLink="/buyer" [queryParams]="{ tab: 'garage' }"
                   class="block text-center py-2 px-3 bg-[#E6E2D8] hover:bg-[#141413] hover:text-white text-[#141413] border border-[#141413] font-mono font-bold text-xs transition">
                  GESTIONAR MI GARAJE
                </a>
              </div>
            </div>
          </div>
        </aside>

        <!-- COLUMNA DERECHA: MATRIZ DE FICHAS TÉCNICAS DE REPUESTOS -->
        <div class="lg:col-span-9 space-y-4">
          <!-- Barra de Estado de Consulta y Ordenamiento -->
          <div class="bg-[#FAF8F5] border border-[#141413] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div class="font-mono text-xs text-[#141413]">
              RESULTADO DE CONSULTA: <strong>{{ parts.length }}</strong> FICHAS TÉCNICAS
              <span *ngIf="filters.search" class="ml-2 px-2 py-0.5 bg-[#E6E2D8] border border-[#141413] font-bold">
                CRITERIO: "{{ filters.search }}"
              </span>
            </div>

            <div class="flex items-center gap-3">
              <label for="sort-parts-select" class="font-mono text-[11px] text-[#52504A] font-bold">ORDEN:</label>
              <select id="sort-parts-select"
                      [(ngModel)]="sortBy"
                      (change)="sortParts()"
                      class="px-3 py-1.5 bg-white border border-[#141413] font-mono text-xs font-bold text-[#141413]">
                <option value="featured">Relevancia Técnica</option>
                <option value="price_asc">Valor: Menor a Mayor</option>
                <option value="price_desc">Valor: Mayor a Menor</option>
                <option value="stock_desc">Mayor Disponibilidad en Bodega</option>
              </select>
            </div>
          </div>

          <!-- Estado Cargando -->
          <div *ngIf="loading" class="tech-sheet p-12 text-center font-mono">
            <p class="text-sm font-bold text-[#141413]">CONSULTANDO BASE DE DATOS DE DESPIECE...</p>
          </div>

          <!-- Estado Vacío -->
          <div *ngIf="!loading && parts.length === 0" class="tech-sheet p-12 text-center">
            <h3 class="font-display text-lg font-bold text-[#141413]">Sin coincidencias para la especificación solicitada</h3>
            <p class="text-xs text-[#52504A] mt-1 mb-4">Verifica el código OEM ingresado o restablece los parámetros de plataforma vehicular.</p>
            <button type="button"
                    (click)="resetFilters()"
                    class="px-4 py-2 bg-[#C82020] text-white font-mono font-bold text-xs border border-[#141413]">
              MOSTRAR CATÁLOGO COMPLETO
            </button>
          </div>

          <!-- GRILLA DE FICHAS DE REPUESTOS (ESTILO ETIQUETA DE CAJA OEM) -->
          <div *ngIf="!loading && parts.length > 0" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            <article *ngFor="let part of parts"
                     class="part-card flex flex-col justify-between">
              <div>
                <!-- Cabecera de Etiqueta Técnica (OEM + Norma) -->
                <div class="bg-[#141413] text-[#FAF8F5] px-3 py-2 flex items-center justify-between border-b border-[#141413] font-mono text-[11px]">
                  <span class="font-bold tracking-tight truncate" title="Número de parte OEM">
                    OEM {{ part.oem_number }}
                  </span>
                  <span class="px-1.5 py-0.5 text-[10px] font-bold shrink-0"
                        [ngClass]="{
                          'bg-[#1B365D] text-white': part.condition_type === 'NEW_OEM',
                          'bg-[#E6E2D8] text-[#141413]': part.condition_type === 'NEW_AFTERMARKET',
                          'bg-[#52504A] text-white': part.condition_type === 'USED'
                        }">
                    {{ getConditionBadge(part.condition_type) }}
                  </span>
                </div>

                <!-- Visor de Imagen sobre Retícula Milimetrada -->
                <div class="relative h-44 blueprint-light-grid border-b border-[#141413] overflow-hidden group">
                  <img [src]="part.image_url"
                       [alt]="part.name"
                       class="w-full h-full object-contain bg-white">

                  <!-- Descuento si aplica -->
                  <span *ngIf="part.discount_percent > 0"
                        class="absolute top-2 left-2 px-2 py-0.5 bg-[#C82020] text-white font-mono text-[10px] font-bold border border-[#141413]">
                    -{{ part.discount_percent }}% DTO
                  </span>

                  <!-- Botón Guardar en Favoritos -->
                  <button
                    type="button"
                    (click)="toggleFavorite(part)"
                    [attr.aria-label]="isFavorite(part.id) ? 'Quitar de favoritos' : 'Guardar en favoritos'"
                    class="absolute top-2 right-2 w-8 h-8 bg-[#FAF8F5] hover:bg-[#E6E2D8] border border-[#141413] flex items-center justify-center transition">
                    <i class="fa-heart text-xs"
                       [ngClass]="isFavorite(part.id) ? 'fa-solid text-[#C82020]' : 'fa-regular text-[#141413]'"></i>
                  </button>

                  <!-- Sello de Calce Verificado -->
                  <div *ngIf="isCompatibleWithActiveVehicle(part)"
                       class="absolute bottom-0 inset-x-0 bg-[#146C32] text-white px-3 py-1 font-mono text-[10px] font-bold flex items-center gap-1.5">
                    <i class="fa-solid fa-check" aria-hidden="true"></i>
                    <span class="truncate">CALCE EXACTO: {{ getActiveVehicleLabel() | uppercase }}</span>
                  </div>
                </div>

                <!-- Cuerpo de Ficha de Despiece -->
                <div class="p-4 space-y-3">
                  <div class="flex items-center justify-between font-mono text-[11px]">
                    <span class="font-bold text-[#C82020] uppercase">{{ part.brand }}</span>
                    <span class="text-[#52504A]">{{ part.category_name || 'Componente' }}</span>
                  </div>

                  <a [routerLink]="['/parts', part.id]"
                     class="font-display font-bold text-[#141413] hover:text-[#C82020] text-base leading-snug line-clamp-2 block min-h-[2.75rem]">
                    {{ part.name }}
                  </a>

                  <!-- Tabla de Especificación Compacta -->
                  <div class="grid grid-cols-2 border border-[#C8C3B8] bg-[#F2EFE9] font-mono text-[11px]">
                    <div class="p-2 border-r border-[#C8C3B8]">
                      <span class="text-[9px] text-[#52504A] block">REF. SKU</span>
                      <span class="font-bold text-[#141413] truncate block">{{ part.sku }}</span>
                    </div>
                    <div class="p-2">
                      <span class="text-[9px] text-[#52504A] block">DISPONIBILIDAD</span>
                      <span *ngIf="part.stock > part.min_stock_alert" class="font-bold text-[#146C32]">
                        {{ part.stock }} UNID.
                      </span>
                      <span *ngIf="part.stock > 0 && part.stock <= part.min_stock_alert" class="font-bold text-[#9A4B06]">
                        CRÍTICO ({{ part.stock }} UN.)
                      </span>
                      <span *ngIf="part.stock <= 0" class="font-bold text-[#C82020]">SIN STOCK</span>
                    </div>
                  </div>

                  <!-- Aplicación de Chasis -->
                  <div class="text-xs text-[#52504A] font-mono truncate" *ngIf="part.compatible_vehicles && part.compatible_vehicles.length > 0">
                    <span>APLICA: </span>
                    <strong class="text-[#141413]">
                      {{ part.compatible_vehicles[0].make }} {{ part.compatible_vehicles[0].model }}
                      <span *ngIf="part.compatible_vehicles.length > 1">[+{{ part.compatible_vehicles.length - 1 }}]</span>
                    </strong>
                  </div>

                  <!-- Proveedor -->
                  <div class="flex items-center justify-between pt-1 border-t border-[#E6E2D8] text-[11px] text-[#52504A]">
                    <span class="truncate max-w-[170px] font-medium">
                      {{ part.shop_name || part.seller_name }}
                    </span>
                    <span *ngIf="part.verified_seller" class="font-mono text-[10px] text-[#1B365D] font-bold">
                      [HOMOLOGADO]
                    </span>
                  </div>
                </div>
              </div>

              <!-- Pie de Ficha: Precio Tabular y Acciones -->
              <div class="px-4 pb-4 pt-3 bg-[#F2EFE9] border-t border-[#141413] space-y-3">
                <div class="flex items-baseline justify-between font-mono">
                  <div>
                    <span class="text-[10px] text-[#52504A] block">VALOR NETO UNITARIO</span>
                    <div class="flex items-baseline gap-2">
                      <span class="text-xl font-bold text-[#141413]">
                        \${{ api.getDiscountedPrice(part) | number:'1.2-2' }}
                      </span>
                      <span *ngIf="part.discount_percent > 0" class="text-xs line-through text-[#78756D]">
                        \${{ part.price | number:'1.2-2' }}
                      </span>
                    </div>
                  </div>
                  <span class="text-[11px] font-bold text-[#146C32]">
                    GARANTÍA {{ part.warranty_months }}M
                  </span>
                </div>

                <div class="grid grid-cols-12 gap-1.5 font-mono text-xs">
                  <a [routerLink]="['/parts', part.id]"
                     class="col-span-4 py-2 px-2 bg-[#FAF8F5] hover:bg-[#E6E2D8] text-[#141413] border border-[#141413] font-bold text-center transition">
                    FICHA
                  </a>

                  <button
                    type="button"
                    (click)="api.toggleCompare(part)"
                    [attr.aria-label]="'Cotejar ' + part.name"
                    class="col-span-3 py-2 px-2 border border-[#141413] font-bold transition flex items-center justify-center"
                    [ngClass]="api.isInCompare(part.id)
                      ? 'bg-[#141413] text-white'
                      : 'bg-[#FAF8F5] hover:bg-[#E6E2D8] text-[#141413]'"
                    title="Agregar al banco de cotejo">
                    <i class="fa-solid fa-ruler-combined"></i>
                  </button>

                  <button
                    type="button"
                    (click)="api.addToCart(part, 1)"
                    [disabled]="part.stock <= 0"
                    class="col-span-5 py-2 px-2 bg-[#C82020] hover:bg-[#9E1616] disabled:bg-[#C8C3B8] text-white border border-[#141413] font-bold transition">
                    + PEDIDO
                  </button>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  `
})
export class CatalogComponent implements OnInit {
  parts: Part[] = [];
  categories: Category[] = [];
  vehicles: Vehicle[] = [];
  availableBrands: string[] = ['Brembo', 'Bosch', 'Gates', 'KYB', 'NGK', 'Valeo', 'Denso', 'Koito OEM Toyota'];
  activeGarage: GarageItem | null = null;
  favoriteIds: number[] = [];

  loading = false;
  sortBy = 'featured';

  filters: {
    search: string;
    category_id: string | number;
    condition_type: string;
    vehicle_id: string | number;
    min_price: string | number;
    max_price: string | number;
    brand: string;
  } = {
    search: '',
    category_id: '',
    condition_type: '',
    vehicle_id: '',
    min_price: '',
    max_price: '',
    brand: ''
  };

  constructor(public api: ApiService) {}

  ngOnInit(): void {
    this.api.activeGarage$.subscribe(g => {
      this.activeGarage = g;
    });
    this.api.favorites$.subscribe(favs => {
      this.favoriteIds = favs;
    });

    this.loadMasterData();
    this.applyFilters();
  }

  loadMasterData(): void {
    this.api.getCategories().subscribe({
      next: (cats) => (this.categories = cats),
      error: () => {}
    });
    this.api.getVehicles().subscribe({
      next: (vehs) => (this.vehicles = vehs),
      error: () => {}
    });
  }

  applyFilters(): void {
    this.loading = true;
    this.api.getParts(this.filters).subscribe({
      next: (res) => {
        this.parts = res;
        this.extractBrands(res);
        this.sortParts();
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  extractBrands(partsList: Part[]): void {
    const set = new Set<string>(this.availableBrands);
    partsList.forEach(p => {
      if (p.brand) set.add(p.brand);
    });
    this.availableBrands = Array.from(set).sort();
  }

  selectCategory(catId: string | number): void {
    this.filters.category_id = catId;
    this.applyFilters();
  }

  applyGarageVehicle(): void {
    if (!this.activeGarage) return;
    if (this.filters.vehicle_id == this.activeGarage.vehicle_id) {
      this.filters.vehicle_id = '';
    } else {
      this.filters.vehicle_id = this.activeGarage.vehicle_id;
    }
    this.applyFilters();
  }

  resetFilters(): void {
    this.filters = {
      search: '',
      category_id: '',
      condition_type: '',
      vehicle_id: '',
      min_price: '',
      max_price: '',
      brand: ''
    };
    this.applyFilters();
  }

  sortParts(): void {
    if (this.sortBy === 'price_asc') {
      this.parts = [...this.parts].sort((a, b) => this.api.getDiscountedPrice(a) - this.api.getDiscountedPrice(b));
    } else if (this.sortBy === 'price_desc') {
      this.parts = [...this.parts].sort((a, b) => this.api.getDiscountedPrice(b) - this.api.getDiscountedPrice(a));
    } else if (this.sortBy === 'stock_desc') {
      this.parts = [...this.parts].sort((a, b) => (b.stock || 0) - (a.stock || 0));
    }
  }

  getSelectedVehicle(): Vehicle | undefined {
    if (!this.filters.vehicle_id) return undefined;
    return this.vehicles.find(v => v.id == Number(this.filters.vehicle_id));
  }

  isCompatibleWithActiveVehicle(part: Part): boolean {
    const targetVehicleId = this.filters.vehicle_id
      ? Number(this.filters.vehicle_id)
      : this.activeGarage?.vehicle_id;
    if (!targetVehicleId || !part.compatible_vehicles) return false;
    return part.compatible_vehicles.some((v: any) => (v.vehicle_id || v.id) === Number(targetVehicleId));
  }

  getActiveVehicleLabel(): string {
    const sel = this.getSelectedVehicle();
    if (sel) return `${sel.make} ${sel.model}`;
    if (this.activeGarage) return `${this.activeGarage.make || ''} ${this.activeGarage.model || this.activeGarage.nickname}`;
    return 'vehículo';
  }

  isFavorite(partId: number): boolean {
    return this.favoriteIds.includes(partId);
  }

  toggleFavorite(part: Part): void {
    if (!this.api.currentUser) {
      this.api.showToast('Autenticación Requerida', 'Inicia sesión como Comprador para guardar favoritos.', 'info');
      this.api.setAuthModalOpen(true);
      return;
    }
    if (this.isFavorite(part.id)) {
      this.api.removeFavorite(part.id).subscribe({
        next: () => this.api.showToast('Retirado de Favoritos', `${part.name}`, 'info')
      });
    } else {
      this.api.addFavorite(part.id).subscribe({
        next: () => this.api.showToast('Guardado en Favoritos', `${part.name}`, 'success')
      });
    }
  }

  getConditionBadge(cond: string): string {
    switch (cond) {
      case 'NEW_OEM': return 'OEM GENUINO';
      case 'NEW_AFTERMARKET': return 'HOMOLOGADO';
      case 'USED': return 'RECUPERADO';
      default: return cond;
    }
  }
}
