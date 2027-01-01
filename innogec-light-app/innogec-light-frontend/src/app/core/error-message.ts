import { HttpErrorResponse } from '@angular/common/http';

/** Message affichable d'une erreur de l'API. */
export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0 || error.status >= 502) return 'Le serveur ne répond pas. Vérifiez votre connexion, puis réessayez.';
    const detail: unknown = (error.error as { detail?: unknown } | null)?.detail;
    if (typeof detail === 'string' && error.status < 500) return detail;
  }
  return 'Une erreur est survenue. Réessayez dans un instant.';
}
