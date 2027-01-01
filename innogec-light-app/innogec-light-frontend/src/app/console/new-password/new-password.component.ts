import { Component, ElementRef, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { errorMessage } from '../../core/error-message';
import * as rules from '../../core/rules';
import { SessionStore } from '../../core/session.store';
import { FieldComponent } from '../../shared/field/field.component';
import { focusFirstError, reveal } from '../../shared/forms';
import { AuthPageComponent } from '../auth-page/auth-page.component';

/** Ouverte depuis l'e-mail. Le jeton est après « # » : le navigateur ne l'envoie à aucun serveur en ouvrant la page. */
@Component({
  selector: 'app-new-password',
  imports: [AuthPageComponent, FieldComponent, ReactiveFormsModule, RouterLink],
  templateUrl: './new-password.component.html',
  styleUrl: './new-password.component.css',
})
export class NewPasswordComponent {
  protected readonly password = new FormControl('', { nonNullable: true, validators: rules.newPassword });
  protected readonly isDone = signal(false);
  protected readonly status = signal('');
  protected readonly isBusy = signal(false);
  private readonly token = inject(ActivatedRoute).snapshot.fragment ?? '';
  private readonly session = inject(SessionStore);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected async submit(): Promise<void> {
    if (this.isBusy()) return;
    if (reveal([this.password])) {
      focusFirstError(this.element);
      return;
    }
    this.isBusy.set(true);
    this.status.set('');
    try {
      await this.session.resetPassword(this.token, this.password.value);
      this.isDone.set(true);
    } catch (error) {
      this.status.set(errorMessage(error));
    } finally {
      this.isBusy.set(false);
    }
  }
}
