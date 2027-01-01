import { Injectable, signal } from '@angular/core';

interface Toast {
  id: number;
  text: string;
  tone: 'success' | 'danger';
}

const LIFETIME = 5000;

/** Messages éphémères, en bas de l'écran. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly list = signal<Toast[]>([]);
  private nextId = 0;

  show(text: string, tone: Toast['tone'] = 'success'): void {
    const id = this.nextId++;
    this.list.update((toasts) => [...toasts, { id, text, tone }]);
    setTimeout(() => this.list.update((toasts) => toasts.filter((toast) => toast.id !== id)), LIFETIME);
  }
}
