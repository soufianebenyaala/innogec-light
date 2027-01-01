import { Routes } from '@angular/router';

import { roleGuard } from './core/auth';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Innogec Light, la gestion d’essais cliniques pour les petites structures',
    loadComponent: () => import('./site/home').then(({ Home }) => Home),
  },
  {
    path: 'connexion',
    title: 'Connexion, Innogec Light',
    loadComponent: () => import('./console/login').then(({ Login }) => Login),
  },
  {
    path: 'espace',
    canActivate: [roleGuard('CUSTOMER')],
    loadChildren: () => import('./console/customer/customer.routes').then(({ customerRoutes }) => customerRoutes),
  },
  {
    path: 'administration',
    canActivate: [roleGuard('ADMIN')],
    loadChildren: () => import('./console/admin/admin.routes').then(({ adminRoutes }) => adminRoutes),
  },
  { path: '**', redirectTo: '' },
];
