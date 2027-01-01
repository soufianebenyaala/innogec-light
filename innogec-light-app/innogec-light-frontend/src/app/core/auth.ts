import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, from, switchMap, throwError } from 'rxjs';

import { Role } from './models';
import { SessionStore, homeOf } from './session.store';

/**
 * Jeton d'accès expiré : on le renouvelle, puis on rejoue la requête, sans que la personne s'en aperçoive.
 * Si la connexion est vraiment terminée, la console renvoie vers la page de connexion.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (request.url.startsWith('/api/auth/')) return next(request);
  const session = inject(SessionStore);
  const router = inject(Router);
  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401) return throwError(() => error);
      return from(session.refresh()).pipe(
        switchMap((isRenewed) => {
          if (isRenewed) return next(request);
          session.clear();
          if (/^\/(espace|administration)/.test(router.url)) void router.navigate(['/connexion'], { queryParams: { suite: router.url } });
          return throwError(() => error);
        }),
      );
    }),
  );
};

/** Ouvre une console seulement au bon rôle. Le serveur vérifie de son côté chaque requête. */
export const roleGuard =
  (role: Role): CanActivateFn =>
  (_route, state) => {
    const account = inject(SessionStore).account();
    const router = inject(Router);
    if (!account) return router.createUrlTree(['/connexion'], { queryParams: { suite: state.url } });
    return account.role === role || router.createUrlTree([homeOf(account.role)]);
  };

/** Message affichable d'une erreur de l'API. */
export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0 || error.status >= 502) return 'Le serveur ne répond pas. Vérifiez votre connexion, puis réessayez.';
    const detail: unknown = (error.error as { detail?: unknown } | null)?.detail;
    if (typeof detail === 'string' && error.status < 500) return detail;
  }
  return 'Une erreur est survenue. Réessayez dans un instant.';
}
