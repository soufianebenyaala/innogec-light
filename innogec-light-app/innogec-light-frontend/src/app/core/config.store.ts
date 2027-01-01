import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { AppConfig } from './models';

/** Réglages publics, chargés avant l'affichage du site. */
@Injectable({ providedIn: 'root' })
export class ConfigStore {
  private readonly http = inject(HttpClient);
  private readonly loaded = signal<AppConfig | null>(null);

  readonly isReady = computed(() => this.loaded() !== null);

  /** Disponible partout où une page s'affiche : App attend `isReady`. */
  readonly config = computed(() => {
    const config = this.loaded();
    if (!config) throw new Error('Configuration non chargée');
    return config;
  });
  readonly plans = computed(() => this.config().plans);

  /** Ne lève pas d'erreur : App propose de réessayer. */
  async load(): Promise<void> {
    try {
      this.loaded.set(await firstValueFrom(this.http.get<AppConfig>('/api/config')));
    } catch {
      this.loaded.set(null);
    }
  }
}
