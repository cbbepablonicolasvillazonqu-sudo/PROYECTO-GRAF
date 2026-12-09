import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService, Part, Vehicle, GarageItem } from '../../services/api.service';

@Component({
  selector: 'app-part-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <!-- RUTA DE DESPIECE (BREADCRUMB TÉCNICO) -->
      <nav aria-label="Ruta de navegación" class="flex items-center gap-2 font-mono text-xs text-[#52504A] mb-5 pb-3 border-b border-[#C8C3B8]">
        <a routerLink="/catalog" class="text-[#141413] hover:text-[#C82020] font-bold flex items-center gap-1.5">
          <i class="fa-solid fa-arrow-left" aria-hidden="true"></i>
          <span>ÍNDICE DE CATÁLOGO</span>
        </a>
        <span>//</span>
        <span>{{ part?.category_name || 'COMPONENTE' }}</span>
        <span>//</span>
        <span class="text-[#141413] font-bold">OEM {{ part?.oem_number }}</span>
      </nav>

      <!-- Estado de Carga -->
      <div *ngIf="loading" class="tech-sheet p-16 text-center font-mono">
        <p class="text-sm font-bold text-[#141413]">CARGANDO HOJA DE ESPECIFICACIÓN TÉCNICA...</p>
      </div>

      <!-- HOJA TÉCNICA DE LA PIEZA -->
      <div *ngIf="!loading && part" class="space-y-8 animate-fade-in">
        <div class="tech-sheet overflow-hidden">
          <!-- Encabezado de Hoja de Ingeniería -->
          <div class="bg-[#141413] text-[#FAF8F5] px-6 py-3 flex flex-wrap items-center justify-between gap-4 font-mono text-xs">
            <div class="flex items-center gap-4">
              <span class="px-2 py-0.5 bg-[#C82020] text-white font-bold">HOJA DE DATOS OEM</span>
              <span>REF: <strong>{{ part.oem_number }}</strong></span>
              <span class="hidden sm:inline text-[#78756D]">|</span>
              <span class="hidden sm:inline">SKU: {{ part.sku }}</span>
            </div>
            <div>
              <span class="px-2 py-0.5 font-bold"
                    [ngClass]="{
                      'bg-[#1B365D] text-white': part.condition_type === 'NEW_OEM',
                      'bg-[#E6E2D8] text-[#141413]': part.condition_type === 'NEW_AFTERMARKET',
                      'bg-[#52504A] text-white': part.condition_type === 'USED'
                    }">
                {{ getConditionLabel(part.condition_type) }}
              </span>
            </div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-12">
            <!-- Columna Izquierda: Fotografía sobre Retícula y Ficha del Proveedor (5 cols) -->
            <div class="lg:col-span-5 p-6 bg-[#F2EFE9] border-b lg:border-b-0 lg:border-r border-[#141413] flex flex-col justify-between">
              <div class="relative blueprint-light-grid border border-[#141413] h-80 sm:h-96 overflow-hidden">
                <img [src]="part.image_url" [alt]="part.name" class="w-full h-full object-contain bg-white">
                <span *ngIf="part.discount_percent > 0"
                      class="absolute top-3 left-3 px-3 py-1 bg-[#C82020] text-white font-mono text-xs font-bold border border-[#141413]">
                  -{{ part.discount_percent }}% DESCUENTO
                </span>
              </div>

              <!-- Placa de Proveedor Homologado -->
              <div class="mt-5 bg-[#FAF8F5] border border-[#141413] p-4">
                <div class="flex items-start justify-between gap-3 pb-3 border-b border-[#C8C3B8]">
                  <div>
                    <div class="font-mono text-[10px] text-[#52504A] font-bold">PROVEEDOR EMISOR</div>
                    <h4 class="font-display font-bold text-base text-[#141413]">{{ part.shop_name || part.seller_name }}</h4>
                    <p class="font-mono text-xs text-[#52504A]">
                      PLAZA: {{ part.seller_city || part.seller?.city || 'Santiago, Chile' }}
                    </p>
                  </div>
                  <div class="text-right font-mono">
                    <span *ngIf="part.verified_seller"
                          class="inline-block px-2 py-0.5 bg-[#1B365D] text-white text-[10px] font-bold">
                      VERIFICADO
                    </span>
                    <div class="text-sm font-bold text-[#141413] mt-1">
                      ★ {{ (part.avg_rating || 5.0) | number:'1.1-1' }} ({{ reviews.length }})
                    </div>
                  </div>
                </div>
                <div class="pt-3 text-xs text-[#52504A]">
                  <strong class="font-mono text-[#141413]">COBERTURA DE GARANTÍA:</strong>
                  {{ part.warranty_policy || part.seller?.warranty_policy || 'Garantía directa por defectos de fabricación y compatibilidad verificada por VIN.' }}
                </div>
              </div>
            </div>

            <!-- Columna Derecha: Especificación Dimensional, Verificador VIN y Orden (7 cols) -->
            <div class="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div class="space-y-5">
                <div class="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <span class="font-bold text-[#C82020]">FABRICANTE: {{ part.brand | uppercase }}</span>
                  <span class="text-[#52504A]">GRUPO: <strong class="text-[#141413]">{{ part.category_name }}</strong></span>
                </div>

                <h1 class="font-display text-2xl sm:text-3xl font-bold text-[#141413] leading-tight">
                  {{ part.name }}
                </h1>

                <!-- Tabla de Cotas y Referencias -->
                <div class="grid grid-cols-2 sm:grid-cols-4 border border-[#141413] bg-[#F2EFE9] font-mono text-xs">
                  <div class="p-3 border-b sm:border-b-0 border-r border-[#C8C3B8]">
                    <span class="text-[10px] text-[#52504A] block">CÓDIGO OEM</span>
                    <span class="font-bold text-[#141413]">{{ part.oem_number }}</span>
                  </div>
                  <div class="p-3 border-b sm:border-b-0 sm:border-r border-[#C8C3B8]">
                    <span class="text-[10px] text-[#52504A] block">REF. SKU</span>
                    <span class="font-bold text-[#141413]">{{ part.sku }}</span>
                  </div>
                  <div class="p-3 border-r border-[#C8C3B8]">
                    <span class="text-[10px] text-[#52504A] block">GARANTÍA</span>
                    <span class="font-bold text-[#146C32]">{{ part.warranty_months }} MESES</span>
                  </div>
                  <div class="p-3">
                    <span class="text-[10px] text-[#52504A] block">MASA / COTAS</span>
                    <span class="font-bold text-[#141413]">{{ part.weight_kg }}kg // {{ part.dimensions }}</span>
                  </div>
                </div>

                <!-- Descripción Técnica -->
                <div class="border-l-2 border-[#141413] pl-4">
                  <div class="font-mono text-[10px] font-bold text-[#52504A] mb-1">NOTAS DE INGENIERÍA Y MONTAJE</div>
                  <p class="text-sm text-[#141413] leading-relaxed">{{ part.description }}</p>
                </div>

                <!-- Verificador Interactivo de Calce por Vehículo -->
                <div class="p-4 border border-[#141413]" [ngClass]="getFitmentBannerClasses()">
                  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div class="font-mono text-xs font-bold uppercase">{{ getFitmentTitle() }}</div>
                      <p class="text-xs mt-0.5">{{ getFitmentDescription() }}</p>
                    </div>
                    <div class="sm:w-64 shrink-0">
                      <label for="detail-vehicle-check" class="sr-only">Comprobar vehículo</label>
                      <select id="detail-vehicle-check"
                              [(ngModel)]="selectedCheckVehicleId"
                              class="w-full px-3 py-2 bg-white border border-[#141413] text-[#141413] font-mono text-xs font-bold">
                        <option [ngValue]="null">-- Comprobar con un vehículo --</option>
                        <option *ngFor="let v of allVehicles" [ngValue]="v.id">
                          {{ v.make }} {{ v.model }} ({{ v.year_from }}-{{ v.year_to }})
                        </option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Bloque de Valor y Emisión de Pedido -->
              <div class="pt-5 border-t-2 border-[#141413] space-y-4">
                <div class="flex flex-wrap items-end justify-between gap-4 font-mono">
                  <div>
                    <span class="text-[10px] text-[#52504A] font-bold block">VALOR UNITARIO DE LISTA</span>
                    <div class="flex items-baseline gap-3">
                      <span class="text-3xl font-bold text-[#141413]">
                        \${{ api.getDiscountedPrice(part) | number:'1.2-2' }}
                      </span>
                      <span *ngIf="part.discount_percent > 0" class="text-sm line-through text-[#78756D]">
                        \${{ part.price | number:'1.2-2' }}
                      </span>
                    </div>
                    <span class="text-[11px] text-[#52504A]">Impuestos y despacho calculados en la orden</span>
                  </div>

                  <div class="text-right">
                    <span *ngIf="part.stock > 0" class="inline-block px-3 py-1 bg-[#E6F4EA] border border-[#146C32] text-[#146C32] text-xs font-bold">
                      EN EXISTENCIA: {{ part.stock }} UNIDADES
                    </span>
                    <span *ngIf="part.stock <= 0" class="inline-block px-3 py-1 bg-[#FDE8E8] border border-[#C82020] text-[#C82020] text-xs font-bold">
                      AGOTADO EN BODEGA
                    </span>
                  </div>
                </div>

                <div class="flex flex-wrap items-stretch gap-3 font-mono">
                  <!-- Selector de Cantidad -->
                  <div class="flex items-center border border-[#141413] bg-white">
                    <button type="button"
                            (click)="quantity = quantity > 1 ? quantity - 1 : 1"
                            aria-label="Disminuir cantidad"
                            class="px-3.5 py-2.5 hover:bg-[#E6E2D8] font-bold">-</button>
                    <span class="px-4 py-2.5 font-bold text-sm border-x border-[#141413]">{{ quantity }}</span>
                    <button type="button"
                            (click)="quantity = quantity < part.stock ? quantity + 1 : quantity"
                            aria-label="Aumentar cantidad"
                            class="px-3.5 py-2.5 hover:bg-[#E6E2D8] font-bold">+</button>
                  </div>

                  <button type="button"
                          (click)="api.addToCart(part, quantity)"
                          [disabled]="part.stock <= 0"
                          class="flex-1 py-3 px-5 bg-[#C82020] hover:bg-[#9E1616] disabled:bg-[#C8C3B8] text-white font-bold text-xs border border-[#141413] shadow-[3px_3px_0px_#141413] transition">
                    AÑADIR A LA ORDEN DE PEDIDO
                  </button>

                  <button type="button"
                          (click)="buyNow()"
                          [disabled]="part.stock <= 0"
                          class="py-3 px-5 bg-[#141413] hover:bg-[#2E2D2A] disabled:bg-[#C8C3B8] text-white font-bold text-xs transition">
                    COMPRAR AHORA
                  </button>

                  <button type="button"
                          (click)="api.toggleCompare(part)"
                          [attr.aria-label]="'Cotejar ' + part.name"
                          class="px-3.5 py-2.5 border border-[#141413] bg-[#FAF8F5] hover:bg-[#E6E2D8] text-xs font-bold"
                          title="Agregar al banco de cotejo">
                    <i class="fa-solid fa-ruler-combined"></i>
                  </button>

                  <button type="button"
                          (click)="toggleFavorite()"
                          [attr.aria-label]="isFavorite() ? 'Quitar de favoritos' : 'Guardar en favoritos'"
                          class="px-3.5 py-2.5 border border-[#141413] bg-[#FAF8F5] hover:bg-[#E6E2D8] text-xs font-bold"
                          title="Guardar en favoritos">
                    <i class="fa-heart" [ngClass]="isFavorite() ? 'fa-solid text-[#C82020]' : 'fa-regular'"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- TABLA DE APLICACIÓN Y MATRIZ DE COMPATIBILIDAD VEHICULAR -->
        <div class="tech-sheet overflow-hidden">
          <div class="bg-[#141413] text-white px-6 py-3 flex items-center justify-between font-mono text-xs">
            <span class="font-bold">MATRIZ OFICIAL DE APLICACIÓN DE CHASIS ({{ compatibleVehicles.length }} MODELOS)</span>
            <span class="text-[#C8C3B8]">FITMENT VERIFICADO</span>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse font-mono text-xs">
              <thead>
                <tr class="bg-[#E6E2D8] border-b border-[#141413] text-[#141413]">
                  <th class="py-3 px-4 border-r border-[#C8C3B8]">MARCA</th>
                  <th class="py-3 px-4 border-r border-[#C8C3B8]">MODELO</th>
                  <th class="py-3 px-4 border-r border-[#C8C3B8]">AÑOS DE PRODUCCIÓN</th>
                  <th class="py-3 px-4 border-r border-[#C8C3B8]">MOTORIZACIÓN / PLATAFORMA</th>
                  <th class="py-3 px-4">OBSERVACIONES DE MONTAJE</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#C8C3B8]">
                <tr *ngFor="let v of compatibleVehicles" class="hover:bg-[#F2EFE9]">
                  <td class="py-3 px-4 font-bold text-[#141413] border-r border-[#C8C3B8]">{{ v.make }}</td>
                  <td class="py-3 px-4 font-bold text-[#141413] border-r border-[#C8C3B8]">{{ v.model }}</td>
                  <td class="py-3 px-4 border-r border-[#C8C3B8]">{{ v.year_from }} &ndash; {{ v.year_to }}</td>
                  <td class="py-3 px-4 text-[#1B365D] font-bold border-r border-[#C8C3B8]">{{ v.engine }}</td>
                  <td class="py-3 px-4 font-sans text-[#52504A]">{{ v.notes || 'Reemplazo directo sin modificaciones de soporte.' }}</td>
                </tr>
                <tr *ngIf="compatibleVehicles.length === 0">
                  <td colspan="5" class="py-6 text-center text-[#52504A]">
                    Pieza de aplicación universal. Consulta con tu número de VIN antes de ordenar.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- CONSULTAS TÉCNICAS PRE-VENTA + RESEÑAS DE TALLER -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <!-- Consultas Técnicas al Proveedor (7 cols) -->
          <div class="lg:col-span-7 tech-sheet p-6 space-y-5">
            <div class="border-b border-[#141413] pb-3">
              <div class="font-mono text-[10px] font-bold text-[#C82020]">SOPORTE DE APLICACIÓN</div>
              <h3 class="font-display text-lg font-bold text-[#141413]">Consultas Técnicas al Proveedor ({{ questions.length }})</h3>
            </div>

            <form (ngSubmit)="submitQuestion()" class="space-y-3">
              <label for="part-question-input" class="block font-mono text-xs font-bold text-[#141413]">
                INGRESA TU CONSULTA (INDICA NÚMERO DE CHASIS / VIN O CÓDIGO DE MOTOR):
              </label>
              <textarea
                id="part-question-input"
                [(ngModel)]="newQuestionText"
                name="question_text"
                rows="2"
                placeholder="Ej: ¿Es compatible con Toyota Hilux 2.8 2021 chasis 8AJBA3CD...?"
                class="w-full p-3 bg-white border border-[#141413] text-sm focus:outline-none"></textarea>
              <div class="flex justify-end">
                <button type="submit"
                        [disabled]="submittingQuestion || !newQuestionText.trim()"
                        class="px-4 py-2 bg-[#141413] hover:bg-[#2E2D2A] disabled:bg-[#C8C3B8] text-white font-mono font-bold text-xs transition">
                  {{ submittingQuestion ? 'ENVIANDO...' : 'ENVIAR CONSULTA TÉCNICA' }}
                </button>
              </div>
            </form>

            <div class="space-y-3 max-h-96 overflow-y-auto pr-1">
              <div *ngFor="let q of questions" class="border border-[#C8C3B8] bg-[#F2EFE9] p-4 space-y-2">
                <div class="flex items-center justify-between font-mono text-[11px] text-[#52504A]">
                  <span class="font-bold text-[#141413]">CONSULTA // {{ q.buyer_name || 'OPERADOR' }}</span>
                  <span>{{ q.created_at | date:'dd/MM/yyyy HH:mm' }}</span>
                </div>
                <p class="text-sm text-[#141413] font-medium">{{ q.question_text }}</p>

                <div *ngIf="q.answer_text" class="mt-2 pl-3 border-l-2 border-[#146C32] bg-[#FAF8F5] p-2.5">
                  <div class="flex items-center justify-between font-mono text-[10px] text-[#146C32] font-bold mb-1">
                    <span>RESPUESTA TÉCNICA DEL PROVEEDOR</span>
                    <span>{{ q.answered_at | date:'dd/MM/yyyy HH:mm' }}</span>
                  </div>
                  <p class="text-xs text-[#141413] leading-relaxed">{{ q.answer_text }}</p>
                </div>

                <div *ngIf="!q.answer_text" class="font-mono text-[11px] text-[#9A4B06]">
                  [PENDIENTE DE RESPUESTA POR BODEGA TÉCNICA]
                </div>
              </div>

              <div *ngIf="questions.length === 0" class="text-center py-8 font-mono text-xs text-[#52504A] border border-dashed border-[#C8C3B8]">
                Sin consultas registradas en esta referencia OEM.
              </div>
            </div>
          </div>

          <!-- Reportes de Instalación / Reseñas Verificadas (5 cols) -->
          <div class="lg:col-span-5 tech-sheet p-6 space-y-5">
            <div class="flex items-center justify-between border-b border-[#141413] pb-3">
              <div>
                <div class="font-mono text-[10px] font-bold text-[#146C32]">AUDITORÍA POST-MONTAJE</div>
                <h3 class="font-display text-lg font-bold text-[#141413]">Evaluaciones ({{ reviews.length }})</h3>
              </div>
              <div class="text-right font-mono">
                <div class="text-2xl font-bold text-[#141413]">{{ (part.avg_rating || 5.0) | number:'1.1-1' }}/5.0</div>
              </div>
            </div>

            <div class="space-y-3 max-h-96 overflow-y-auto pr-1">
              <div *ngFor="let r of reviews" class="bg-[#F2EFE9] border border-[#C8C3B8] p-4 space-y-2">
                <div class="flex items-center justify-between font-mono text-xs">
                  <span class="font-bold text-[#141413]">{{ r.buyer_name || 'Comprador Verificado' }}</span>
                  <span class="px-1.5 py-0.5 bg-[#E6F4EA] border border-[#146C32] text-[#146C32] text-[10px] font-bold">
                    {{ r.rating }}/5 ★
                  </span>
                </div>
                <p class="text-xs text-[#141413] leading-relaxed">{{ r.comment }}</p>
                <div class="font-mono text-[10px] text-[#52504A]">FECHA: {{ r.created_at | date:'dd/MM/yyyy' }}</div>
              </div>

              <div *ngIf="reviews.length === 0" class="text-center py-8 font-mono text-xs text-[#52504A] border border-dashed border-[#C8C3B8]">
                Sin reportes de montaje registrados hasta la fecha.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class PartDetailComponent implements OnInit {
  part: any = null;
  compatibleVehicles: Vehicle[] = [];
  questions: any[] = [];
  reviews: any[] = [];
  allVehicles: Vehicle[] = [];
  activeGarage: GarageItem | null = null;
  selectedCheckVehicleId: number | null = null;

  loading = true;
  quantity = 1;
  newQuestionText = '';
  submittingQuestion = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    public api: ApiService
  ) {}

  ngOnInit(): void {
    this.api.activeGarage$.subscribe(g => {
      this.activeGarage = g;
      if (g && !this.selectedCheckVehicleId) {
        this.selectedCheckVehicleId = g.vehicle_id;
      }
    });

    this.api.getVehicles().subscribe({
      next: (v) => (this.allVehicles = v),
      error: () => {}
    });

    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.loadPartDetail(id);
      }
    });
  }

  loadPartDetail(id: string | number): void {
    this.loading = true;
    this.api.getPartById(id).subscribe({
      next: (res) => {
        const data = this.api.extractObject(res, ['part', 'data']);
        this.part = data;
        this.compatibleVehicles = data.compatible_vehicles || res.compatible_vehicles || [];
        this.questions = data.questions || res.questions || [];
        this.reviews = data.reviews || res.reviews || [];
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.api.showToast('Error', 'No se pudo cargar el detalle del repuesto.', 'error');
      }
    });
  }

  checkCompatibilityStatus(): 'compatible' | 'incompatible' | 'none' {
    const checkId = this.selectedCheckVehicleId || this.activeGarage?.vehicle_id;
    if (!checkId) return 'none';
    const match = this.compatibleVehicles.some((v: any) => (v.vehicle_id || v.id) === Number(checkId));
    return match ? 'compatible' : 'incompatible';
  }

  getFitmentBannerClasses(): string {
    const st = this.checkCompatibilityStatus();
    if (st === 'compatible') return 'bg-[#E6F4EA] border-[#146C32] text-[#146C32]';
    if (st === 'incompatible') return 'bg-[#FDE8E8] border-[#C82020] text-[#9E1616]';
    return 'bg-[#E6E2D8] border-[#141413] text-[#141413]';
  }

  getFitmentTitle(): string {
    const st = this.checkCompatibilityStatus();
    if (st === 'compatible') return 'CALCE MECÁNICO CONFIRMADO PARA EL CHASIS SELECCIONADO';
    if (st === 'incompatible') return 'ADVERTENCIA: PIEZA NO COMPATIBLE CON EL VEHÍCULO SELECCIONADO';
    return 'VERIFICADOR DE CALCE POR PLATAFORMA VEHICULAR';
  }

  getFitmentDescription(): string {
    const checkId = this.selectedCheckVehicleId || this.activeGarage?.vehicle_id;
    const veh = this.allVehicles.find(v => v.id === Number(checkId));
    const st = this.checkCompatibilityStatus();
    if (st === 'compatible' && veh) {
      const compatRow = this.compatibleVehicles.find((v: any) => (v.vehicle_id || v.id) === Number(checkId));
      return `${veh.make} ${veh.model} (${veh.year_from}-${veh.year_to}) ${veh.engine} — ${compatRow?.notes || 'Ajuste directo OEM'}`;
    }
    if (st === 'incompatible' && veh) {
      return `El código OEM ${this.part?.oem_number} no figura en la matriz de aplicación para ${veh.make} ${veh.model}.`;
    }
    return 'Selecciona una unidad a la derecha para validar compatibilidad contra la matriz OEM.';
  }

  buyNow(): void {
    if (!this.part) return;
    this.api.addToCart(this.part, this.quantity);
    this.router.navigate(['/buyer'], { queryParams: { tab: 'cart' } });
  }

  isFavorite(): boolean {
    return this.part ? this.api.favoriteIds.includes(this.part.id) : false;
  }

  toggleFavorite(): void {
    if (!this.part) return;
    if (!this.api.currentUser) {
      this.api.showToast('Inicia Sesión', 'Ingresa como Comprador para guardar favoritos.', 'info');
      this.api.setAuthModalOpen(true);
      return;
    }
    if (this.isFavorite()) {
      this.api.removeFavorite(this.part.id).subscribe();
    } else {
      this.api.addFavorite(this.part.id).subscribe();
    }
  }

  submitQuestion(): void {
    if (!this.part || !this.newQuestionText.trim()) return;
    if (!this.api.currentUser) {
      this.api.showToast('Inicia Sesión', 'Debes iniciar sesión para enviar una consulta técnica.', 'warning');
      this.api.setAuthModalOpen(true);
      return;
    }
    this.submittingQuestion = true;
    this.api.askQuestion({ part_id: this.part.id, question_text: this.newQuestionText.trim() }).subscribe({
      next: () => {
        this.submittingQuestion = false;
        this.newQuestionText = '';
        this.api.showToast('Consulta Registrada', 'El proveedor responderá tu consulta técnica.', 'success');
        this.loadPartDetail(this.part.id);
      },
      error: (err) => {
        this.submittingQuestion = false;
        this.api.showToast('Error', err?.error?.message || 'No se pudo registrar la consulta.', 'error');
      }
    });
  }

  getConditionLabel(cond: string): string {
    switch (cond) {
      case 'NEW_OEM': return 'OEM GENUINO';
      case 'NEW_AFTERMARKET': return 'ALTERNATIVO HOMOLOGADO';
      case 'USED': return 'RECUPERADO / DESARME';
      default: return cond;
    }
  }
}
