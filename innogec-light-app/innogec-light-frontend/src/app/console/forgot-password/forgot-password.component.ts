import { Component, ElementRef, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { errorMessage } from '../../core/error-message';
import { ConfigStore } from '../../core/config.store';
import * as rules from '../../core/rules';
import { SessionStore } from '../../core/session.store';
import { FieldComponent } from '../../shared/field/field.component';
import { focusFirstError, reveal } from '../../shared/forms';
import { AuthPageComponent } from '../auth-page/auth-page.component';

@Component({
  selector: 'app-forgot-password',
  imports: [AuthPageComponent, FieldComponent, ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.component.html',
  styleUrl: './forgot-password.component.css',
})
export class ForgotPasswordComponent {
  protected readonly config = inject(ConfigStore).config;
  protected readonly email = new FormControl('', { nonNullable: true, validators: rules.email });
  protected readonly sentTo = signal('');
  protected readonly status = signal('');
  protected readonly isBusy = signal(false);
  private readonly session = inject(SessionStore);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected async submit(): Promise<void> {
    if (this.isBusy()) return;
    if (reveal([this.email])) {
      focusFirstError(this.element);
      return;
    }
    this.isBusy.set(true);
    this.status.set('');
    try {
      const email = this.email.value.trim();
      await this.session.forgotPassword(email);
      this.sentTo.set(email);
    } catch (error) {
      this.status.set(errorMessage(error));
    } finally {
      this.isBusy.set(false);
    }
  }
}
