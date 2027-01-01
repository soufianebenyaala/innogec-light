import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { Role } from './models';
import { SessionStore, homeOf } from './session.store';

/** Ouvre une console seulement au bon rôle. Le serveur vérifie de son côté chaque requête. */
export const roleGuard =
  (role: Role): CanActivateFn =>
  (_route, state) => {
    const account = inject(SessionStore).account();
    const router = inject(Router);
    if (!account) return router.createUrlTree(['/connexion'], { queryParams: { suite: state.url } });
    return account.role === role || router.createUrlTree([homeOf(account.role)]);
  };
