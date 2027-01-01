import { Component, computed, effect, input, signal, untracked } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

export type Option = string | { value: string; label: string };

/** Champ complet : libellé, saisie, aide et erreur, reliés pour les lecteurs d'écran. */
@Component({
  selector: 'app-field',
  imports: [ReactiveFormsModule],
  host: { class: 'field', style: 'display: block', '[class.is-valid]': 'isValid()' },
  template: `
    <label [for]="fieldId()">
      {{ label() }}
      @if (required()) {
        <span class="required" aria-hidden="true">*</span>
      }
    </label>
    @switch (type()) {
      @case ('textarea') {
        <textarea
          [id]="fieldId()"
          [formControl]="control()"
          [rows]="rows()"
          [attr.maxlength]="maxlength()"
          [required]="required()"
          [attr.aria-invalid]="message() ? 'true' : null"
          [attr.aria-describedby]="describedBy()"
        ></textarea>
      }
      @case ('select') {
        <select [id]="fieldId()" [formControl]="control()" [attr.aria-describedby]="describedBy()">
          @for (option of choices(); track option.value) {
            <option [value]="option.value">{{ option.label }}</option>
          }
        </select>
      }
      @default {
        <input
          [id]="fieldId()"
          [type]="type()"
          [formControl]="control()"
          [attr.autocomplete]="autocomplete()"
          [attr.placeholder]="placeholder() || null"
          [attr.maxlength]="maxlength()"
          [attr.inputmode]="inputmode() || null"
          [attr.min]="min() || null"
          [attr.max]="max() || null"
          [required]="required()"
          [attr.aria-invalid]="message() ? 'true' : null"
          [attr.aria-describedby]="describedBy()"
          (input)="checkPartialDate($event)"
          (blur)="checkPartialDate($event)"
        />
      }
    }
    @if (hint()) {
      <p class="help" [id]="fieldId() + '-help'">{{ hint() }}</p>
    }
    <p class="error" [id]="fieldId() + '-error'">{{ message() }}</p>
  `,
})
export class Field {
  readonly fieldId = input.required<string>();
  readonly label = input.required<string>();
  readonly control = input.required<FormControl<string>>();
  readonly type = input<'text' | 'email' | 'tel' | 'password' | 'date' | 'search' | 'textarea' | 'select'>('text');
  readonly options = input<readonly Option[]>([]);
  readonly required = input(false);
  readonly hint = input('');
  readonly placeholder = input('');
  readonly autocomplete = input('off');
  readonly inputmode = input('');
  readonly maxlength = input<number | null>(null);
  readonly rows = input(3);
  readonly min = input('');
  readonly max = input('');

  /** Les contrôles de formulaire ne sont pas des signaux : leurs événements relancent les calculs ci-dessous. */
  private readonly changes = signal(0);

  protected readonly choices = computed(() => this.options().map((option) => (typeof option === 'string' ? { value: option, label: option } : option)));
  protected readonly message = computed(() => {
    this.changes();
    const { touched, errors } = this.control();
    return touched ? ((errors?.['message'] as string | undefined) ?? '') : '';
  });
  protected readonly isValid = computed(() => {
    this.changes();
    const { touched, dirty, valid, value, validator } = this.control();
    return Boolean(validator) && (touched || dirty) && valid && value.trim() !== '';
  });
  protected readonly describedBy = computed(() => `${this.hint() ? `${this.fieldId()}-help ` : ''}${this.fieldId()}-error`);

  constructor() {
    effect((onCleanup) => {
      const subscription = this.control().events.subscribe(() => this.changes.update((count) => count + 1));
      untracked(() => this.changes.update((count) => count + 1));
      onCleanup(() => subscription.unsubscribe());
    });
  }

  /** Une date incomplète est vide pour le formulaire : sans ce contrôle, elle serait ignorée en silence. */
  protected checkPartialDate(event: Event): void {
    if (this.type() === 'date' && (event.target as HTMLInputElement).validity.badInput) {
      this.control().setErrors({ message: 'Cette date est incomplète.' });
    }
  }
}
