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
    path: 'mot-de-passe-oublie',
    title: 'Mot de passe oublié, Innogec Light',
    loadComponent: () => import('./console/forgot-password').then(({ ForgotPassword }) => ForgotPassword),
  },
  {
    path: 'nouveau-mot-de-passe',
    title: 'Nouveau mot de passe, Innogec Light',
    loadComponent: () => import('./console/new-password').then(({ NewPassword }) => NewPassword),
  },
  {
    path: 'confirmer-email',
    title: 'Confirmer votre adresse, Innogec Light',
    loadComponent: () => import('./console/confirm-email').then(({ ConfirmEmail }) => ConfirmEmail),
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
