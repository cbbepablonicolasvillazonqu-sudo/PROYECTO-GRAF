import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { BehaviorSubject, Observable, of, tap, catchError, map } from 'rxjs';

export interface User {
  id: number;
  name: string;
  email: string;
  role: 'BUYER' | 'SELLER' | 'ADMIN';
  status?: 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
  shop_name?: string;
  tax_id?: string;
  phone?: string;
  city?: string;
  warranty_policy?: string;
  verified_seller?: number | boolean;
  balance?: number;
  created_at?: string;
}

export interface Vehicle {
  id: number;
  make: string;
  model: string;
  year_from: number;
  year_to: number;
  engine: string;
  notes?: string;
}

export interface GarageItem {
  id: number;
  user_id?: number;
  vehicle_id: number;
  nickname: string;
  vin?: string;
  is_primary?: number | boolean;
  make?: string;
  model?: string;
  year_from?: number;
  year_to?: number;
  engine?: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  parent_id?: number | null;
  description?: string;
  icon?: string;
  is_active?: number | boolean;
  parts_count?: number;
}

export interface Part {
  id: number;
  seller_id: number;
  category_id: number;
  sku: string;
  oem_number: string;
  name: string;
  description: string;
  condition_type: 'NEW_OEM' | 'NEW_AFTERMARKET' | 'USED';
  brand: string;
  price: number;
  discount_percent: number;
  final_price?: number;
  stock: number;
  min_stock_alert: number;
  image_url: string;
  weight_kg: number;
  dimensions: string;
  status: 'ACTIVE' | 'PAUSED' | 'BANNED';
  warranty_months: number;
  created_at?: string;
  category_name?: string;
  seller_name?: string;
  shop_name?: string;
  verified_seller?: number | boolean;
  seller_city?: string;
  warranty_policy?: string;
  compatible_vehicles?: Vehicle[];
  questions?: any[];
  reviews?: any[];
  avg_rating?: number;
  review_count?: number;
}

export interface CartItem {
  part: Part;
  quantity: number;
}

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message: string;
}

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  // Usa http://localhost:3000/api/v1 en entorno local o ruta relativa /api/v1
  public apiUrl = (typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'))
    ? 'http://localhost:3000/api/v1'
    : '/api/v1';

  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  private activeGarageSubject = new BehaviorSubject<GarageItem | null>(null);
  public activeGarage$ = this.activeGarageSubject.asObservable();

  private cartSubject = new BehaviorSubject<CartItem[]>([]);
  public cart$ = this.cartSubject.asObservable();

  private compareSubject = new BehaviorSubject<Part[]>([]);
  public compare$ = this.compareSubject.asObservable();

  private favoritesSubject = new BehaviorSubject<number[]>([]);
  public favorites$ = this.favoritesSubject.asObservable();

  private toastsSubject = new BehaviorSubject<ToastMessage[]>([]);
  public toasts$ = this.toastsSubject.asObservable();

  private compareModalOpenSubject = new BehaviorSubject<boolean>(false);
  public compareModalOpen$ = this.compareModalOpenSubject.asObservable();

  private authModalOpenSubject = new BehaviorSubject<boolean>(false);
  public authModalOpen$ = this.authModalOpenSubject.asObservable();

  private toastCounter = 1;

  constructor(private http: HttpClient) {
    this.restoreLocalState();
  }

  private restoreLocalState(): void {
    try {
      const savedUser = localStorage.getItem('autoparts_user');
      const savedToken = localStorage.getItem('autoparts_token');
      if (savedUser && savedToken) {
        const user = JSON.parse(savedUser);
        this.currentUserSubject.next(user);
      }

      const savedCart = localStorage.getItem('autoparts_cart');
      if (savedCart) {
        this.cartSubject.next(JSON.parse(savedCart));
      }

      const savedCompare = localStorage.getItem('autoparts_compare');
      if (savedCompare) {
        this.compareSubject.next(JSON.parse(savedCompare));
      }

      const savedGarage = localStorage.getItem('autoparts_active_garage');
      if (savedGarage) {
        this.activeGarageSubject.next(JSON.parse(savedGarage));
      }
    } catch (e) {
      console.warn('Error restaurando estado local:', e);
    }
  }

  public get currentUser(): User | null {
    return this.currentUserSubject.value;
  }

  public get activeGarage(): GarageItem | null {
    return this.activeGarageSubject.value;
  }

  public get cartItems(): CartItem[] {
    return this.cartSubject.value;
  }

  public get compareItems(): Part[] {
    return this.compareSubject.value;
  }

  public get favoriteIds(): number[] {
    return this.favoritesSubject.value;
  }

  /** Valor de la cabecera Authorization de la sesión actual, o null si no hay sesión. */
  public get authorizationHeader(): string | null {
    const token = localStorage.getItem('autoparts_token');
    return token ? `Bearer ${token}` : null;
  }

  private getHeaders(): HttpHeaders {
    let headers = new HttpHeaders({ 'Content-Type': 'application/json' });
    const authorization = this.authorizationHeader;
    if (authorization) {
      headers = headers.set('Authorization', authorization);
    }
    return headers;
  }

  // Normalizadores para flexibilidad de respuestas del backend
  public extractArray<T = any>(res: any, possibleKeys: string[] = []): T[] {
    if (!res) return [];
    if (Array.isArray(res)) return res;
    for (const key of [...possibleKeys, 'data', 'items', 'parts', 'categories', 'vehicles', 'orders', 'users', 'disputes', 'questions', 'favorites', 'garage', 'addresses', 'payouts', 'demoUsers', 'demo_users']) {
      if (res[key] && Array.isArray(res[key])) {
        return res[key];
      }
    }
    if (res.data && typeof res.data === 'object') {
      for (const key of possibleKeys) {
        if (Array.isArray(res.data[key])) return res.data[key];
      }
    }
    return [];
  }

  public extractObject<T = any>(res: any, possibleKeys: string[] = []): T {
    if (!res) return {} as T;
    for (const key of [...possibleKeys, 'data', 'part', 'order', 'invoice', 'user', 'dashboard', 'settings']) {
      if (res[key] && typeof res[key] === 'object' && !Array.isArray(res[key])) {
        return res[key];
      }
    }
    return res as T;
  }

  // =========================================================================
  // NOTIFICACIONES TOAST Y MODALES GLOBALES
  // =========================================================================
  public showToast(title: string, message: string, type: 'success' | 'error' | 'info' | 'warning' = 'success'): void {
    const id = this.toastCounter++;
    const current = this.toastsSubject.value;
    this.toastsSubject.next([...current, { id, title, message, type }]);
    setTimeout(() => this.removeToast(id), 4500);
  }

  public removeToast(id: number): void {
    this.toastsSubject.next(this.toastsSubject.value.filter(t => t.id !== id));
  }

  public setCompareModalOpen(open: boolean): void {
    this.compareModalOpenSubject.next(open);
  }

  public setAuthModalOpen(open: boolean): void {
    this.authModalOpenSubject.next(open);
  }

  public setActiveGarage(vehicle: GarageItem | null): void {
    this.activeGarageSubject.next(vehicle);
    if (vehicle) {
      localStorage.setItem('autoparts_active_garage', JSON.stringify(vehicle));
    } else {
      localStorage.removeItem('autoparts_active_garage');
    }
  }

  // =========================================================================
  // GESTIÓN DE CARRITO Y COMPARADOR TÉCNICO
  // =========================================================================
  public getDiscountedPrice(part: Part): number {
    if (!part) return 0;
    const price = Number(part.price) || 0;
    const discount = Number(part.discount_percent) || 0;
    if (discount > 0) {
      return Number((price * (1 - discount / 100)).toFixed(2));
    }
    return price;
  }

  public addToCart(part: Part, quantity: number = 1): void {
    const items = [...this.cartSubject.value];
    const existingIndex = items.findIndex(i => i.part.id === part.id);
    if (existingIndex >= 0) {
      const newQty = Math.min(items[existingIndex].quantity + quantity, part.stock || 99);
      items[existingIndex] = { ...items[existingIndex], quantity: newQty };
    } else {
      items.push({ part, quantity: Math.min(quantity, part.stock || 99) });
    }
    this.cartSubject.next(items);
    localStorage.setItem('autoparts_cart', JSON.stringify(items));
    this.showToast('Agregado al Carrito', `${part.name} (${quantity} un.)`, 'success');
  }

  public updateCartQuantity(partId: number, quantity: number): void {
    let items = [...this.cartSubject.value];
    if (quantity <= 0) {
      items = items.filter(i => i.part.id !== partId);
    } else {
      items = items.map(i => i.part.id === partId ? { ...i, quantity: Math.min(quantity, i.part.stock || 99) } : i);
    }
    this.cartSubject.next(items);
    localStorage.setItem('autoparts_cart', JSON.stringify(items));
  }

  public removeFromCart(partId: number): void {
    const items = this.cartSubject.value.filter(i => i.part.id !== partId);
    this.cartSubject.next(items);
    localStorage.setItem('autoparts_cart', JSON.stringify(items));
  }

  public clearCart(): void {
    this.cartSubject.next([]);
    localStorage.removeItem('autoparts_cart');
  }

  public toggleCompare(part: Part): void {
    const current = [...this.compareSubject.value];
    const exists = current.some(p => p.id === part.id);
    if (exists) {
      const updated = current.filter(p => p.id !== part.id);
      this.compareSubject.next(updated);
      localStorage.setItem('autoparts_compare', JSON.stringify(updated));
      this.showToast('Comparador Técnico', `Se quitó "${part.sku}" del comparador.`, 'info');
    } else {
      if (current.length >= 3) {
        this.showToast('Límite de Comparación', 'Puedes comparar hasta un máximo de 3 repuestos lado a lado.', 'warning');
        return;
      }
      const updated = [...current, part];
      this.compareSubject.next(updated);
      localStorage.setItem('autoparts_compare', JSON.stringify(updated));
      this.showToast('Comparador Técnico', `"${part.name}" agregado para comparar (${updated.length}/3).`, 'info');
    }
  }

  public isInCompare(partId: number): boolean {
    return this.compareSubject.value.some(p => p.id === partId);
  }

  public clearCompare(): void {
    this.compareSubject.next([]);
    localStorage.removeItem('autoparts_compare');
  }

  // =========================================================================
  // 1. AUTH (/api/v1/auth)
  // =========================================================================
  public login(credentials: { email: string; password: string }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/auth/login`, credentials).pipe(
      tap(res => {
        const token = res.token || res.data?.token;
        const user = res.user || res.data?.user;
        if (token && user) {
          this.saveSession(token, user);
        }
      })
    );
  }

  public register(payload: {
    name: string;
    email: string;
    password: string;
    role: string;
    shop_name?: string;
    tax_id?: string;
    phone?: string;
    city?: string;
  }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/auth/register`, payload).pipe(
      tap(res => {
        const token = res.token || res.data?.token;
        const user = res.user || res.data?.user;
        if (token && user) {
          this.saveSession(token, user);
        }
      })
    );
  }

  public getMe(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/auth/me`, { headers: this.getHeaders() }).pipe(
      tap(res => {
        const user = res.user || res.data?.user || (res.id ? res : null);
        if (user) {
          this.currentUserSubject.next(user);
          localStorage.setItem('autoparts_user', JSON.stringify(user));
        }
      })
    );
  }

  public updateProfile(payload: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/auth/profile`, payload, { headers: this.getHeaders() }).pipe(
      tap(res => {
        const user = res.user || res.data?.user || (this.currentUser ? { ...this.currentUser, ...payload } : null);
        if (user) {
          this.currentUserSubject.next(user);
          localStorage.setItem('autoparts_user', JSON.stringify(user));
        }
      })
    );
  }

  public getDemoUsers(): Observable<any[]> {
    return this.http.get<any>(`${this.apiUrl}/auth/demo-users`).pipe(
      map(res => this.extractArray(res, ['users', 'demoUsers', 'demo_users'])),
      catchError(() => of([
        { id: 3, name: 'Nicolás Rojas (Comprador)', email: 'comprador@autoparts.com', role: 'BUYER', password: '123456' },
        { id: 2, name: 'Carlos Mendoza (ProMotor)', email: 'vendedor@autoparts.com', role: 'SELLER', shop_name: 'Repuestos ProMotor Chile & Latam', password: '123456' },
        { id: 1, name: 'Admin Principal', email: 'admin@autoparts.com', role: 'ADMIN', password: '123456' }
      ]))
    );
  }

  public saveSession(token: string, user: User): void {
    localStorage.setItem('autoparts_token', token);
    localStorage.setItem('autoparts_user', JSON.stringify(user));
    this.currentUserSubject.next(user);
    if (user.role === 'BUYER') {
      this.loadBuyerContext();
    }
  }

  public logout(): void {
    localStorage.removeItem('autoparts_token');
    localStorage.removeItem('autoparts_user');
    this.currentUserSubject.next(null);
    this.favoritesSubject.next([]);
  }

  public loadBuyerContext(): void {
    if (!this.currentUser) return;
    this.getGarage().subscribe({
      next: (garage) => {
        if (garage.length > 0 && !this.activeGarage) {
          const primary = garage.find((g: any) => g.is_primary) || garage[0];
          this.setActiveGarage(primary);
        }
      },
      error: () => {}
    });
    this.getFavorites().subscribe({
      next: (favs) => {
        const ids = favs.map((f: any) => f.part_id || f.id);
        this.favoritesSubject.next(ids);
      },
      error: () => {}
    });
  }

  // =========================================================================
  // 2. CATÁLOGO PÚBLICO (/api/v1/catalog)
  // =========================================================================
  public getCategories(): Observable<Category[]> {
    return this.http.get<any>(`${this.apiUrl}/catalog/categories`).pipe(
      map(res => this.extractArray<Category>(res, ['categories']))
    );
  }

  public getVehicles(): Observable<Vehicle[]> {
    return this.http.get<any>(`${this.apiUrl}/catalog/vehicles`).pipe(
      map(res => this.extractArray<Vehicle>(res, ['vehicles']))
    );
  }

  public getParts(filters: {
    search?: string;
    category_id?: string | number;
    condition_type?: string;
    vehicle_id?: string | number;
    min_price?: string | number;
    max_price?: string | number;
    brand?: string;
  } = {}): Observable<Part[]> {
    let params = new HttpParams();
    Object.entries(filters).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        params = params.set(key, String(val));
      }
    });
    return this.http.get<any>(`${this.apiUrl}/catalog/parts`, { params }).pipe(
      map(res => this.extractArray<Part>(res, ['parts']))
    );
  }

  public getPartById(id: number | string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/catalog/parts/${id}`);
  }

  // =========================================================================
  // 3. MÓDULO COMPRADOR (/api/v1/buyer)
  // =========================================================================
  public getGarage(): Observable<GarageItem[]> {
    return this.http.get<any>(`${this.apiUrl}/buyer/garage`, { headers: this.getHeaders() }).pipe(
      map(res => this.extractArray<GarageItem>(res, ['garage', 'vehicles']))
    );
  }

  public addGarageVehicle(payload: { vehicle_id: number; nickname: string; vin?: string; is_primary?: boolean }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/buyer/garage`, payload, { headers: this.getHeaders() });
  }

  public deleteGarageVehicle(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/buyer/garage/${id}`, { headers: this.getHeaders() });
  }

  public getAddresses(): Observable<any[]> {
    return this.http.get<any>(`${this.apiUrl}/buyer/addresses`, { headers: this.getHeaders() }).pipe(
      map(res => this.extractArray(res, ['addresses']))
    );
  }

  public addAddress(payload: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/buyer/addresses`, payload, { headers: this.getHeaders() });
  }

  public deleteAddress(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/buyer/addresses/${id}`, { headers: this.getHeaders() });
  }

  public getFavorites(): Observable<any[]> {
    return this.http.get<any>(`${this.apiUrl}/buyer/favorites`, { headers: this.getHeaders() }).pipe(
      map(res => this.extractArray(res, ['favorites'])),
      tap(favs => {
        const ids = favs.map((f: any) => f.part_id || f.id);
        this.favoritesSubject.next(ids);
      })
    );
  }

  public addFavorite(partId: number): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/buyer/favorites/${partId}`, {}, { headers: this.getHeaders() }).pipe(
      tap(() => {
        const current = this.favoritesSubject.value;
        if (!current.includes(partId)) {
          this.favoritesSubject.next([...current, partId]);
        }
      })
    );
  }

  public removeFavorite(partId: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/buyer/favorites/${partId}`, { headers: this.getHeaders() }).pipe(
      tap(() => {
        this.favoritesSubject.next(this.favoritesSubject.value.filter(id => id !== partId));
      })
    );
  }

  public askQuestion(payload: { part_id: number; question_text: string }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/buyer/questions`, payload, { headers: this.getHeaders() });
  }

  public checkout(payload: {
    items: { part_id: number; quantity: number }[];
    shipping_address: any;
    payment_method: string;
    card_holder: string;
    card_number: string;
    simulate_failure?: boolean;
  }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/buyer/checkout`, payload, { headers: this.getHeaders() });
  }

  public getBuyerOrders(): Observable<any[]> {
    return this.http.get<any>(`${this.apiUrl}/buyer/orders`, { headers: this.getHeaders() }).pipe(
      map(res => this.extractArray(res, ['orders']))
    );
  }

  public getOrderInvoice(orderId: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/buyer/orders/${orderId}/invoice`, { headers: this.getHeaders() });
  }

  public confirmDelivery(orderId: number, itemId: number): Observable<any> {
    return this.http.put<any>(
      `${this.apiUrl}/buyer/orders/${orderId}/items/${itemId}/confirm-delivery`,
      {},
      { headers: this.getHeaders() }
    );
  }

  public createReview(payload: { order_id: number; part_id: number; rating: number; comment: string }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/buyer/reviews`, payload, { headers: this.getHeaders() });
  }

  public getBuyerDisputes(): Observable<any[]> {
    return this.http.get<any>(`${this.apiUrl}/buyer/disputes`, { headers: this.getHeaders() }).pipe(
      map(res => this.extractArray(res, ['disputes']))
    );
  }

  public createDispute(payload: { order_id: number; order_item_id?: number | null; reason: string; description: string }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/buyer/disputes`, payload, { headers: this.getHeaders() });
  }

  // =========================================================================
  // 4. MÓDULO VENDEDOR (/api/v1/seller)
  // =========================================================================
  public getSellerDashboard(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/seller/dashboard`, { headers: this.getHeaders() });
  }

  public getSellerParts(): Observable<Part[]> {
    return this.http.get<any>(`${this.apiUrl}/seller/parts`, { headers: this.getHeaders() }).pipe(
      map(res => this.extractArray<Part>(res, ['parts']))
    );
  }

  public createSellerPart(payload: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/seller/parts`, payload, { headers: this.getHeaders() });
  }

  public updateSellerPart(id: number, payload: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/seller/parts/${id}`, payload, { headers: this.getHeaders() });
  }

  public quickUpdatePartStock(id: number, payload: { stock?: number; price?: number; status?: string; discount_percent?: number }): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/seller/parts/${id}/quick-stock`, payload, { headers: this.getHeaders() });
  }

  public deleteSellerPart(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/seller/parts/${id}`, { headers: this.getHeaders() });
  }

  public getSellerOrders(): Observable<any[]> {
    return this.http.get<any>(`${this.apiUrl}/seller/orders`, { headers: this.getHeaders() }).pipe(
      map(res => this.extractArray(res, ['orders', 'items', 'order_items']))
    );
  }

  public updateShipmentStatus(itemId: number, payload: { item_status: string; carrier_name?: string; tracking_number?: string }): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/seller/orders/items/${itemId}/shipment`, payload, { headers: this.getHeaders() });
  }

  public getSellerQuestions(): Observable<any[]> {
    return this.http.get<any>(`${this.apiUrl}/seller/questions`, { headers: this.getHeaders() }).pipe(
      map(res => this.extractArray(res, ['questions']))
    );
  }

  public answerQuestion(questionId: number, answer_text: string): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/seller/questions/${questionId}/answer`, { answer_text }, { headers: this.getHeaders() });
  }

  public getSellerDisputes(): Observable<any[]> {
    return this.http.get<any>(`${this.apiUrl}/seller/disputes`, { headers: this.getHeaders() }).pipe(
      map(res => this.extractArray(res, ['disputes']))
    );
  }

  public respondDispute(disputeId: number, payload: { seller_response: string; accept_refund: boolean }): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/seller/disputes/${disputeId}/respond`, payload, { headers: this.getHeaders() });
  }

  public requestPayout(payload: { amount: number; bank_info: string }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/seller/payouts`, payload, { headers: this.getHeaders() });
  }

  // =========================================================================
  // 5. MÓDULO ADMINISTRADOR (/api/v1/admin)
  // =========================================================================
  public getAdminDashboard(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/admin/dashboard`, { headers: this.getHeaders() });
  }

  public updatePlatformSettings(payload: {
    commission_rate: number;
    base_shipping_cost: number;
    tax_rate: number;
    support_email?: string;
  }): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/admin/settings`, payload, { headers: this.getHeaders() });
  }

  public getAdminUsers(filters?: { role?: string; status?: string; search?: string }): Observable<any[]> {
    let params = new HttpParams();
    if (filters) {
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params = params.set(k, v);
      });
    }
    return this.http.get<any>(`${this.apiUrl}/admin/users`, { headers: this.getHeaders(), params }).pipe(
      map(res => this.extractArray(res, ['users']))
    );
  }

  public createAdminUser(payload: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/admin/users`, payload, { headers: this.getHeaders() });
  }

  public updateAdminUserStatus(id: number, payload: { status?: string; role?: string; verified_seller?: boolean | number }): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/admin/users/${id}/status`, payload, { headers: this.getHeaders() });
  }

  public createCategory(payload: { name: string; slug?: string; description?: string; icon?: string; is_active?: boolean | number }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/admin/categories`, payload, { headers: this.getHeaders() });
  }

  public updateCategory(id: number, payload: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/admin/categories/${id}`, payload, { headers: this.getHeaders() });
  }

  public deleteCategory(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/admin/categories/${id}`, { headers: this.getHeaders() });
  }

  public createVehicle(payload: { make: string; model: string; year_from: number; year_to: number; engine: string }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/admin/vehicles`, payload, { headers: this.getHeaders() });
  }

  public updateVehicle(id: number, payload: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/admin/vehicles/${id}`, payload, { headers: this.getHeaders() });
  }

  public deleteVehicle(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/admin/vehicles/${id}`, { headers: this.getHeaders() });
  }

  public getAdminParts(): Observable<Part[]> {
    return this.http.get<any>(`${this.apiUrl}/admin/parts`, { headers: this.getHeaders() }).pipe(
      map(res => this.extractArray<Part>(res, ['parts']))
    );
  }

  public moderatePart(id: number, payload: { status: 'ACTIVE' | 'PAUSED' | 'BANNED'; reason?: string }): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/admin/parts/${id}/moderate`, payload, { headers: this.getHeaders() });
  }

  public getAdminOrders(): Observable<any[]> {
    return this.http.get<any>(`${this.apiUrl}/admin/orders`, { headers: this.getHeaders() }).pipe(
      map(res => this.extractArray(res, ['orders']))
    );
  }

  public getAdminDisputes(): Observable<any[]> {
    return this.http.get<any>(`${this.apiUrl}/admin/disputes`, { headers: this.getHeaders() }).pipe(
      map(res => this.extractArray(res, ['disputes']))
    );
  }

  public resolveDispute(id: number, payload: { status: 'RESOLVED_REFUND' | 'RESOLVED_RELEASED'; admin_resolution_notes: string }): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/admin/disputes/${id}/resolve`, payload, { headers: this.getHeaders() });
  }
}
