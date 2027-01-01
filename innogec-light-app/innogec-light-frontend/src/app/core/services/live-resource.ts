import { httpResource } from '@angular/common/http';
import { DestroyRef, inject } from '@angular/core';

/** Données relues quand l'onglet redevient visible : un client et l'administration avancent chacun de leur côté. */
export function liveResource<T>(url: () => string | undefined) {
  const resource = httpResource<T>(url);
  const reload = () => {
    if (!document.hidden) resource.reload();
  };
  document.addEventListener('visibilitychange', reload);
  inject(DestroyRef).onDestroy(() => document.removeEventListener('visibilitychange', reload));
  return resource;
}
