import { Component, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';

import { errorMessage } from '../../../core/error-message';
import * as rules from '../../../core/rules';
import { SessionStore } from '../../../core/session.store';
import { FieldComponent } from '../../../shared/field/field.component';
import { focusFirstError, reveal } from '../../../shared/forms';
import { ToastService } from '../../../shared/toast.service';

@Component({
  selector: 'app-customer-profile',
  imports: [FieldComponent, ReactiveFormsModule],
  host: { class: 'page' },
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.css',
})
export class CustomerProfileComponent {
  protected readonly session = inject(SessionStore);
  protected readonly status = signal('');
  protected readonly isBusy = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    fullName: ['', rules.required('Indiquez le nom du contact.')],
    organization: ['', rules.required('Indiquez le nom de votre organisation.')],
    contactEmail: ['', rules.email],
    phone: ['', rules.phone],
    address: [''],
    country: ['', rules.required('Indiquez votre pays.')],
  });
  private readonly toasts = inject(ToastService);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    this.reset();
  }

  protected reset(): void {
    this.form.reset(this.session.account()?.profile);
    this.status.set('');
  }

  protected async save(): Promise<void> {
    if (this.isBusy()) return;
    this.status.set(reveal(Object.values(this.form.controls)));
    if (this.status()) {
      focusFirstError(this.element);
      return;
    }
    this.isBusy.set(true);
    try {
      await this.session.saveProfile(this.form.getRawValue());
      this.reset();
      this.toasts.show('Votre profil est enregistré.');
    } catch (error) {
      this.status.set(errorMessage(error));
    } finally {
      this.isBusy.set(false);
    }
  }
}
