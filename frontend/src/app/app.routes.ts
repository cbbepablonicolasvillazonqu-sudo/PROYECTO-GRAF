import { inject } from '@angular/core';
import { Routes, Router, CanActivateFn } from '@angular/router';
import { CatalogComponent } from './components/catalog/catalog.component';
import { PartDetailComponent } from './components/part-detail/part-detail.component';
import { BuyerPanelComponent } from './components/buyer/buyer-panel.component';
import { SellerPanelComponent } from './components/seller/seller-panel.component';
import { AdminPanelComponent } from './components/admin/admin-panel.component';
import { LoginComponent } from './components/login/login.component';
import { ApiService } from './services/api.service';

export const authGuard: CanActivateFn = (route, state) => {
  const api = inject(ApiService);
  const router = inject(Router);
  const user = api.currentUser;

  if (!user) {
    api.showToast('Autenticación Requerida', 'Inicia sesión con tus credenciales para acceder a este módulo.', 'warning');
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }

  const allowedRoles = route.data?.['roles'] as string[] | undefined;
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    api.showToast(
      'Acceso Restringido por Rol',
      `Tu cuenta actual (${user.role}) no tiene permisos para este módulo. Inicia sesión con la cuenta correspondiente.`,
      'warning'
    );
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
  }

  return true;
};

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'catalog', component: CatalogComponent },
  { path: 'parts/:id', component: PartDetailComponent },
  {
    path: 'buyer',
    component: BuyerPanelComponent,
    canActivate: [authGuard],
    data: { roles: ['BUYER', 'ADMIN'] }
  },
  {
    path: 'seller',
    component: SellerPanelComponent,
    canActivate: [authGuard],
    data: { roles: ['SELLER', 'ADMIN'] }
  },
  {
    path: 'admin',
    component: AdminPanelComponent,
    canActivate: [authGuard],
    data: { roles: ['ADMIN'] }
  },
  { path: '**', redirectTo: 'login' }
];
