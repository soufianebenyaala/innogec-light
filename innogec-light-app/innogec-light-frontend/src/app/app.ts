import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { ConfigStore } from './core/config.store';
import { ToastList } from './shared/toasts';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastList],
  template: `
    @if (config.isReady()) {
      <router-outlet />
    } @else {
      <main class="empty">
        <h1>Service momentanément indisponible</h1>
        <p>Le serveur d’Innogec Light ne répond pas.</p>
        <button class="button button--primary" type="button" (click)="retry()">Réessayer</button>
      </main>
    }
    <app-toasts />
  `,
})
export class App {
  protected readonly config = inject(ConfigStore);

  protected retry(): void {
    window.location.reload();
  }
}
