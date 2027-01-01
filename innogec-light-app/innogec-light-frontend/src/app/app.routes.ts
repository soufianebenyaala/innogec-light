import { Routes } from '@angular/router';

import { roleGuard } from './core/role.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'Innogec Light, la gestion d’essais cliniques pour les petites structures',
    loadComponent: () => import('./site/home/home.component').then(({ HomeComponent }) => HomeComponent),
  },
  {
    path: 'connexion',
    title: 'Connexion, Innogec Light',
    loadComponent: () => import('./console/login/login.component').then(({ LoginComponent }) => LoginComponent),
  },
  {
    path: 'mot-de-passe-oublie',
    title: 'Mot de passe oublié, Innogec Light',
    loadComponent: () => import('./console/forgot-password/forgot-password.component').then(({ ForgotPasswordComponent }) => ForgotPasswordComponent),
  },
  {
    path: 'nouveau-mot-de-passe',
    title: 'Nouveau mot de passe, Innogec Light',
    loadComponent: () => import('./console/new-password/new-password.component').then(({ NewPasswordComponent }) => NewPasswordComponent),
  },
  {
    path: 'confirmer-email',
    title: 'Confirmer votre adresse, Innogec Light',
    loadComponent: () => import('./console/confirm-email/confirm-email.component').then(({ ConfirmEmailComponent }) => ConfirmEmailComponent),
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
  {
    path: '**',
    title: 'Page introuvable, Innogec Light',
    loadComponent: () => import('./site/not-found/not-found.component').then(({ NotFoundComponent }) => NotFoundComponent),
  },
];
