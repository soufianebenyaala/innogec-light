import { Component, ElementRef, effect, inject, input, output, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { ConfigStore } from '../../../core/config.store';
import { Profile } from '../../../core/models';
import * as rules from '../../../core/rules';
import { SessionStore } from '../../../core/session.store';
import { FieldComponent } from '../../../shared/field/field.component';
import { focusFirstError, reveal } from '../../../shared/forms';
import { GoogleButtonComponent } from '../../../shared/google-button/google-button.component';

/** Création de compte ou connexion, sans quitter la demande. */
@Component({
  selector: 'app-account-step',
  imports: [FieldComponent, GoogleButtonComponent, ReactiveFormsModule],
  templateUrl: './account-step.component.html',
  styleUrl: './account-step.component.css',
})
export class AccountStepComponent {
  /** Coordonnées de la demande, reprises dans le nouveau compte. */
  readonly profile = input.required<Profile>();
  /** Page à ouvrir au retour de Google. */
  readonly next = input.required<string>();
  readonly leaving = output();

  protected readonly config = inject(ConfigStore).config;
  protected readonly isNew = signal(true);
  protected readonly email = new FormControl('', { nonNullable: true, validators: rules.email });
  protected readonly password = new FormControl('', { nonNullable: true });
  private readonly session = inject(SessionStore);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    effect(() => this.email.setValue(this.profile().contactEmail));
    effect(() => {
      this.password.setValidators(this.isNew() ? rules.newPassword : rules.required('Indiquez votre mot de passe.'));
      this.password.updateValueAndValidity();
    });
  }

  /** Ouvre la connexion. Renvoie false si la saisie est à corriger. Une erreur du serveur est levée. */
  async connect(): Promise<boolean> {
    if (reveal([this.email, this.password])) {
      focusFirstError(this.element);
      return false;
    }
    const email = this.email.value.trim();
    await (this.isNew() ? this.session.register(email, this.password.value, this.profile()) : this.session.login(email, this.password.value));
    return true;
  }
}
