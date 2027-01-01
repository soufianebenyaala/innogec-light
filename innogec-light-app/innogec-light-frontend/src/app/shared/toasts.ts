import { Component, Injectable, inject, signal } from '@angular/core';

import { Icon } from './icon';

interface Toast {
  id: number;
  text: string;
  tone: 'success' | 'danger';
}

const LIFETIME = 5000;

/** Messages éphémères, en bas de l'écran. */
@Injectable({ providedIn: 'root' })
export class Toasts {
  readonly list = signal<Toast[]>([]);
  private nextId = 0;

  show(text: string, tone: Toast['tone'] = 'success'): void {
    const id = this.nextId++;
    this.list.update((toasts) => [...toasts, { id, text, tone }]);
    setTimeout(() => this.list.update((toasts) => toasts.filter((toast) => toast.id !== id)), LIFETIME);
  }
}

@Component({
  selector: 'app-toasts',
  imports: [Icon],
  template: `
    <div class="toasts" role="status">
      @for (toast of toasts.list(); track toast.id) {
        <p class="toast toast--{{ toast.tone }}">
          <app-icon [name]="toast.tone === 'success' ? 'check' : 'alert'" />
          <span>{{ toast.text }}</span>
        </p>
      }
    </div>
  `,
})
export class ToastList {
  protected readonly toasts = inject(Toasts);
}
