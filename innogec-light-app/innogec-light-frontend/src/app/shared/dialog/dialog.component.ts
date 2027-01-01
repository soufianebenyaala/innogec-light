import { Component, ElementRef, afterNextRender, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormControl, FormRecord, ReactiveFormsModule, ValidatorFn } from '@angular/forms';

import { errorMessage } from '../../core/error-message';
import { DialogOptions, DialogService } from '../dialog.service';
import { FieldComponent } from '../field/field.component';
import { focusFirstError, reveal } from '../forms';

/** Fenêtre de confirmation, avec des champs si besoin. */
@Component({
  selector: 'app-dialog',
  imports: [FieldComponent, ReactiveFormsModule],
  templateUrl: './dialog.component.html',
  styleUrl: './dialog.component.css',
})
export class DialogComponent {
  readonly options = input.required<DialogOptions>();

  protected readonly dialogs = inject(DialogService);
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
