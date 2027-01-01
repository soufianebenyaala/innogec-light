import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, from, switchMap, throwError } from 'rxjs';

import { SessionStore } from './session.store';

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
