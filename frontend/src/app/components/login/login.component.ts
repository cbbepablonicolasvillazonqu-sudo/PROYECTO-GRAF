import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <section class="min-h-[calc(100vh-8rem)] py-10 px-4 sm:px-6 flex items-center justify-center">
      <div class="max-w-5xl w-full bg-[#FAF8F5] border-2 border-[#141413] shadow-[6px_6px_0px_#141413] grid grid-cols-1 lg:grid-cols-12">

        <!-- COLUMNA IZQUIERDA: FICHA DE ESPECIFICACIÓN DE ACCESO -->
        <div class="lg:col-span-5 bg-[#141413] text-[#FAF8F5] p-8 flex flex-col justify-between border-b-2 lg:border-b-0 lg:border-r-2 border-[#141413]">
          <div>
            <div class="flex items-center justify-between border-b border-[#2E2D2A] pb-4 mb-6 font-mono text-xs">
              <span class="text-[#C82020] font-bold">DOC // AUTH-GATEWAY</span>
              <span class="text-[#9A968C]">REV. 2026</span>
            </div>

            <h1 class="font-display text-2xl sm:text-3xl font-bold text-white leading-tight mb-3">
              Control de Acceso por Rol Operativo
            </h1>
            <p class="text-xs text-[#C8C3B8] leading-relaxed mb-6">
              Ingresa tus credenciales registradas en MariaDB para acceder a tu terminal correspondiente. Cada cuenta habilita permisos específicos mediante validación JWT.
            </p>

            <!-- TABLA TÉCNICA DE CREDENCIALES PRECARGADAS -->
            <div class="border border-[#3D3B37] bg-[#1A1918]">
              <div class="px-3 py-2 bg-[#2E2D2A] font-mono text-[10px] font-bold text-white flex items-center justify-between">
                <span>CUENTAS REGISTRADAS EN BASE DE DATOS</span>
                <span class="text-[#C82020]">CLAVE: 123456</span>
              </div>
              <div class="divide-y divide-[#2E2D2A] font-mono text-[11px]">
                <div class="p-3 flex items-center justify-between gap-2">
                  <div>
                    <div class="text-white font-bold">comprador&#64;autoparts.com</div>
                    <div class="text-[10px] text-[#9A968C]">Nicolás Rojas &mdash; Garaje VIN, Compras, Reclamos</div>
                  </div>
                  <button type="button"
                          (click)="fillCredentials('comprador@autoparts.com', '123456')"
                          class="px-2 py-1 bg-[#2E2D2A] hover:bg-[#C82020] text-white text-[10px] font-bold transition shrink-0">
                    Cargar
                  </button>
                </div>

                <div class="p-3 flex items-center justify-between gap-2">
                  <div>
                    <div class="text-white font-bold">vendedor&#64;autoparts.com</div>
                    <div class="text-[10px] text-[#9A968C]">ProMotor &mdash; Inventario OEM, Despachos, Finanzas</div>
                  </div>
                  <button type="button"
                          (click)="fillCredentials('vendedor@autoparts.com', '123456')"
                          class="px-2 py-1 bg-[#2E2D2A] hover:bg-[#C82020] text-white text-[10px] font-bold transition shrink-0">
                    Cargar
                  </button>
                </div>

                <div class="p-3 flex items-center justify-between gap-2">
                  <div>
                    <div class="text-white font-bold">admin&#64;autoparts.com</div>
                    <div class="text-[10px] text-[#9A968C]">Admin Central &mdash; KPIs, Taxonomía, Arbitraje</div>
                  </div>
                  <button type="button"
                          (click)="fillCredentials('admin@autoparts.com', '123456')"
                          class="px-2 py-1 bg-[#2E2D2A] hover:bg-[#C82020] text-white text-[10px] font-bold transition shrink-0">
                    Cargar
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="pt-6 mt-6 border-t border-[#2E2D2A] flex items-center justify-between font-mono text-[11px] text-[#9A968C]">
            <span>ESTADO: EN LÍNEA</span>
            <a routerLink="/catalog" class="text-white hover:text-[#C82020] underline">
              Explorar catálogo público
            </a>
          </div>
        </div>

        <!-- COLUMNA DERECHA: FORMULARIO DE AUTENTICACIÓN -->
        <div class="lg:col-span-7 p-8 flex flex-col justify-center">
          <!-- Selector de Modo: Ingreso vs Alta de Cuenta -->
          <div class="grid grid-cols-2 border border-[#141413] mb-6 font-mono text-xs font-bold">
            <button type="button"
                    (click)="activeTab = 'login'; errorMessage = ''"
                    class="py-3 text-center transition"
                    [ngClass]="activeTab === 'login' ? 'bg-[#141413] text-white' : 'bg-[#E6E2D8] text-[#52504A] hover:text-[#141413]'">
              INGRESO DE OPERADOR
            </button>
            <button type="button"
                    (click)="activeTab = 'register'; errorMessage = ''"
                    class="py-3 text-center border-l border-[#141413] transition"
                    [ngClass]="activeTab === 'register' ? 'bg-[#141413] text-white' : 'bg-[#E6E2D8] text-[#52504A] hover:text-[#141413]'">
              ALTA DE NUEVA CUENTA
            </button>
          </div>

          <!-- Alerta de Error -->
          <div *ngIf="errorMessage"
               role="alert"
               class="mb-5 p-3.5 bg-[#FDE8E8] border-l-4 border-[#C82020] text-[#9E1616] text-xs font-semibold flex items-center gap-2.5">
            <i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i>
            <span>{{ errorMessage }}</span>
          </div>

          <!-- FORMULARIO LOGIN -->
          <form *ngIf="activeTab === 'login'" (ngSubmit)="onSubmitLogin()" class="space-y-5">
            <div>
              <label for="login-email" class="block font-mono text-xs font-bold text-[#141413] mb-1.5">
                CORREO ELECTRÓNICO REGISTRADO
              </label>
              <input id="login-email"
                     type="email"
                     [(ngModel)]="loginForm.email"
                     name="email"
                     required
                     autocomplete="username"
                     placeholder="usuario@autoparts.com"
                     class="w-full px-3.5 py-2.5 bg-white border border-[#141413] text-[#141413] font-mono text-sm focus:outline-none">
            </div>

            <div>
              <label for="login-password" class="block font-mono text-xs font-bold text-[#141413] mb-1.5">
                CLAVE DE ACCESO
              </label>
              <div class="relative">
                <input id="login-password"
                       [type]="showPassword ? 'text' : 'password'"
                       [(ngModel)]="loginForm.password"
                       name="password"
                       required
                       autocomplete="current-password"
                       placeholder="Ingresa tu contraseña"
                       class="w-full pl-3.5 pr-16 py-2.5 bg-white border border-[#141413] text-[#141413] font-mono text-sm focus:outline-none">
                <button type="button"
                        (click)="showPassword = !showPassword"
                        class="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1 font-mono text-[10px] font-bold bg-[#E6E2D8] text-[#141413] border border-[#C8C3B8]">
                  {{ showPassword ? 'OCULTAR' : 'VER' }}
                </button>
              </div>
            </div>

            <button type="submit"
                    [disabled]="loading"
                    class="w-full py-3 bg-[#C82020] hover:bg-[#9E1616] disabled:bg-[#78756D] text-white font-display font-bold text-sm tracking-wide transition border border-[#141413] shadow-[3px_3px_0px_#141413]">
              {{ loading ? 'VALIDANDO CREDENCIALES...' : 'AUTENTICAR Y ENTRAR AL MÓDULO' }}
            </button>
          </form>

          <!-- FORMULARIO REGISTRO -->
          <form *ngIf="activeTab === 'register'" (ngSubmit)="onSubmitRegister()" class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label for="reg-name" class="block font-mono text-xs font-bold text-[#141413] mb-1">NOMBRE COMPLETO *</label>
                <input id="reg-name" type="text" [(ngModel)]="registerForm.name" name="reg_name" required
                       placeholder="Ej. Martín Morales"
                       class="w-full px-3 py-2 bg-white border border-[#141413] text-sm">
              </div>
              <div>
                <label for="reg-role" class="block font-mono text-xs font-bold text-[#141413] mb-1">PERFIL OPERATIVO *</label>
                <select id="reg-role" [(ngModel)]="registerForm.role" name="reg_role"
                        class="w-full px-3 py-2 bg-white border border-[#141413] text-sm font-semibold">
                  <option value="BUYER">Comprador / Taller Mecánico</option>
                  <option value="SELLER">Proveedor / Casa de Repuestos</option>
                </select>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label for="reg-email" class="block font-mono text-xs font-bold text-[#141413] mb-1">CORREO ELECTRÓNICO *</label>
                <input id="reg-email" type="email" [(ngModel)]="registerForm.email" name="reg_email" required
                       placeholder="contacto@taller.cl"
                       class="w-full px-3 py-2 bg-white border border-[#141413] font-mono text-sm">
              </div>
              <div>
                <label for="reg-pass" class="block font-mono text-xs font-bold text-[#141413] mb-1">CONTRASEÑA *</label>
                <input id="reg-pass" type="password" [(ngModel)]="registerForm.password" name="reg_password" required
                       placeholder="Mínimo 6 caracteres"
                       class="w-full px-3 py-2 bg-white border border-[#141413] font-mono text-sm">
              </div>
            </div>

            <div *ngIf="registerForm.role === 'SELLER'" class="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-[#E6E2D8] border border-[#141413]">
              <div>
                <label for="reg-shop" class="block font-mono text-xs font-bold text-[#141413] mb-1">RAZÓN SOCIAL / TIENDA *</label>
                <input id="reg-shop" type="text" [(ngModel)]="registerForm.shop_name" name="reg_shop"
                       placeholder="Importadora Sur Ltda."
                       class="w-full px-3 py-2 bg-white border border-[#141413] text-sm">
              </div>
              <div>
                <label for="reg-tax" class="block font-mono text-xs font-bold text-[#141413] mb-1">RUT / IDENTIFICACIÓN FISCAL *</label>
                <input id="reg-tax" type="text" [(ngModel)]="registerForm.tax_id" name="reg_tax"
                       placeholder="76.543.210-K"
                       class="w-full px-3 py-2 bg-white border border-[#141413] font-mono text-sm">
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label for="reg-phone" class="block font-mono text-xs font-bold text-[#141413] mb-1">TELÉFONO DE CONTACTO</label>
                <input id="reg-phone" type="text" [(ngModel)]="registerForm.phone" name="reg_phone"
                       placeholder="+56 9 8765 4321"
                       class="w-full px-3 py-2 bg-white border border-[#141413] font-mono text-sm">
              </div>
              <div>
                <label for="reg-city" class="block font-mono text-xs font-bold text-[#141413] mb-1">CIUDAD / PLAZA</label>
                <input id="reg-city" type="text" [(ngModel)]="registerForm.city" name="reg_city"
                       placeholder="Santiago"
                       class="w-full px-3 py-2 bg-white border border-[#141413] text-sm">
              </div>
            </div>

            <button type="submit"
                    [disabled]="loading"
                    class="w-full py-3 bg-[#141413] hover:bg-[#2E2D2A] text-white font-display font-bold text-sm tracking-wide transition border border-[#141413]">
              {{ loading ? 'REGISTRANDO OPERADOR...' : 'COMPLETAR REGISTRO E INGRESAR' }}
            </button>
          </form>
        </div>
      </div>
    </section>
  `
})
export class LoginComponent implements OnInit {
  activeTab: 'login' | 'register' = 'login';
  loading = false;
  showPassword = false;
  errorMessage = '';
  returnUrl = '';

  loginForm = {
    email: '',
    password: ''
  };

  registerForm = {
    name: '',
    email: '',
    password: '',
    role: 'BUYER',
    shop_name: '',
    tax_id: '',
    phone: '',
    city: ''
  };

  constructor(
    private api: ApiService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '';
    const tab = this.route.snapshot.queryParams['tab'];
    if (tab === 'register') {
      this.activeTab = 'register';
    }
  }

  fillCredentials(email: string, password: string): void {
    this.activeTab = 'login';
    this.loginForm.email = email;
    this.loginForm.password = password;
    this.errorMessage = '';
  }

  onSubmitLogin(): void {
    if (!this.loginForm.email.trim() || !this.loginForm.password.trim()) {
      this.errorMessage = 'Ingresa tu correo electrónico y clave de acceso.';
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.api.login({
      email: this.loginForm.email.trim(),
      password: this.loginForm.password
    }).subscribe({
      next: (res) => {
        this.loading = false;
        const user = res.user || res.data?.user;
        this.api.showToast(
          'Credenciales Verificadas',
          `Sesión iniciada como ${user?.name || this.loginForm.email}`,
          'success'
        );
        this.navigateByRole(user?.role);
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err?.error?.message || 'Credenciales inválidas. Verifica el correo y la contraseña.';
      }
    });
  }

  onSubmitRegister(): void {
    if (!this.registerForm.name.trim() || !this.registerForm.email.trim() || !this.registerForm.password.trim()) {
      this.errorMessage = 'Completa todos los campos obligatorios marcados con asterisco.';
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.api.register(this.registerForm).subscribe({
      next: (res) => {
        this.loading = false;
        const user = res.user || res.data?.user;
        this.api.showToast('Registro Completado', `Bienvenido/a, ${user?.name}`, 'success');
        this.navigateByRole(user?.role);
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = err?.error?.message || 'No se pudo completar el alta de cuenta.';
      }
    });
  }

  private navigateByRole(role?: string): void {
    if (this.returnUrl) {
      this.router.navigateByUrl(this.returnUrl);
      return;
    }
    if (role === 'ADMIN') {
      this.router.navigate(['/admin']);
    } else if (role === 'SELLER') {
      this.router.navigate(['/seller']);
    } else {
      this.api.loadBuyerContext();
      this.router.navigate(['/buyer']);
    }
  }
}
