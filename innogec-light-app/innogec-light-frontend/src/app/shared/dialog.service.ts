import { Injectable, signal } from '@angular/core';
import { ValidatorFn } from '@angular/forms';

export interface DialogField {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'select';
  options?: string[];
  required?: boolean;
  help?: string;
  value?: string;
  validators?: ValidatorFn[];
}

export interface DialogOptions {
  title: string;
  text: string;
  confirmLabel: string;
  danger?: boolean;
  fields?: DialogField[];
  /** Une erreur garde la fenêtre ouverte et s'affiche dedans. */
  onConfirm: (values: Record<string, string>) => Promise<unknown>;
}

/** Ouvre une fenêtre de confirmation depuis n'importe quelle page de la console. */
@Injectable({ providedIn: 'root' })
export class DialogService {
  readonly current = signal<DialogOptions | null>(null);

  open(options: DialogOptions): void {
    this.current.set(options);
  }

  close(): void {
    this.current.set(null);
  }
}
