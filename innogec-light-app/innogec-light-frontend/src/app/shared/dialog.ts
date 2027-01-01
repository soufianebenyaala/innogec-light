import { Component, ElementRef, Injectable, afterNextRender, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormControl, FormRecord, ReactiveFormsModule, ValidatorFn } from '@angular/forms';

import { errorMessage } from '../core/auth';
import { Field } from './field';
import { focusFirstError, reveal } from './forms';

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
export class Dialogs {
  readonly current = signal<DialogOptions | null>(null);

  open(options: DialogOptions): void {
    this.current.set(options);
  }

  close(): void {
    this.current.set(null);
  }
}

@Component({
  selector: 'app-dialog',
  imports: [Field, ReactiveFormsModule],
  template: `
    <dialog #dialog class="dialog" aria-labelledby="dialog-title" (close)="dialogs.close()">
      <h2 id="dialog-title">{{ options().title }}</h2>
      <p>{{ options().text }}</p>
      <form [formGroup]="form()" novalidate (ngSubmit)="confirm()">
        @for (field of fields(); track field.id) {
          <app-field
            [fieldId]="'dialog-' + field.id"
            [label]="field.label"
            [type]="field.type"
            [control]="form().controls[field.id]"
            [options]="field.options ?? []"
            [required]="field.required ?? false"
            [hint]="field.help ?? ''"
            [rows]="4"
            [maxlength]="field.type === 'textarea' ? 3800 : null"
          />
        }
        <p class="form-status" role="alert">{{ status() }}</p>
        <div class="actions">
          <button class="button" [class]="options().danger ? 'button--danger' : 'button--primary'" type="submit" [disabled]="isBusy()">
            {{ options().confirmLabel }}
          </button>
          <button class="button button--outline" type="button" (click)="dialog.close()">Annuler</button>
        </div>
      </form>
    </dialog>
  `,
})
export class Dialog {
  readonly options = input.required<DialogOptions>();

  protected readonly dialogs = inject(Dialogs);
  protected readonly status = signal('');
  protected readonly isBusy = signal(false);
  protected readonly fields = computed(() => this.options().fields ?? []);
  protected readonly form = computed(() => {
    const controls = this.fields().map(({ id, value, required, validators = [] }) => {
      const filled: ValidatorFn = (control) => (String(control.value).trim() ? null : { message: 'Ce champ est nécessaire.' });
      return [id, new FormControl(value ?? '', { nonNullable: true, validators: required ? [filled, ...validators] : validators })] as const;
    });
    return new FormRecord<FormControl<string>>(Object.fromEntries(controls));
  });
  private readonly element = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => this.element().nativeElement.showModal());
  }

  protected async confirm(): Promise<void> {
    if (this.isBusy()) return;
    if (reveal(Object.values(this.form().controls))) {
      focusFirstError(this.element().nativeElement);
      return;
    }
    this.isBusy.set(true);
    try {
      const values = Object.entries(this.form().getRawValue()).map(([id, value]) => [id, value.trim()]);
      await this.options().onConfirm(Object.fromEntries(values) as Record<string, string>);
      this.element().nativeElement.close();
    } catch (error) {
      this.status.set(errorMessage(error));
    } finally {
      this.isBusy.set(false);
    }
  }
}
