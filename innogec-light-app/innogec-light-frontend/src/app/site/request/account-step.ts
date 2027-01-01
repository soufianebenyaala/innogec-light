import { Component, ElementRef, effect, inject, input, output, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { ConfigStore } from '../../core/config.store';
import { Profile } from '../../core/models';
import * as rules from '../../core/rules';
import { SessionStore } from '../../core/session.store';
import { Field } from '../../shared/field';
import { focusFirstError, reveal } from '../../shared/forms';
import { GoogleButton } from '../../shared/google-button';

/** Création de compte ou connexion, sans quitter la demande. */
@Component({
  selector: 'app-account-step',
  imports: [Field, GoogleButton, ReactiveFormsModule],
  styles: `
    :host { display: block; margin-bottom: 22px; }
    h3 { margin-bottom: 4px; }
    .choice-line { margin-block: 10px 16px; }
    .forgot { margin-top: 10px; }
    app-google-button { display: block; max-width: 360px; margin-top: 18px; }
  `,
  template: `
    <h3>{{ isNew() ? 'Créez votre espace client' : 'Connectez-vous à votre espace client' }}</h3>
    <p>Vous y suivrez votre demande, vos paiements et vos documents.</p>
    <p class="choice-line">
      {{ isNew() ? 'Vous avez déjà un compte ?' : 'Pas encore de compte ?' }}
      <button class="link-button" type="button" (click)="isNew.set(!isNew())">{{ isNew() ? 'Me connecter' : 'Créer un compte' }}</button>
    </p>
    <div class="fields">
      <app-field fieldId="account-email" label="E-mail de connexion" type="email" autocomplete="username" [required]="true" [control]="email" />
      <app-field
        fieldId="account-password"
        label="Mot de passe"
        type="password"
        [autocomplete]="isNew() ? 'new-password' : 'current-password'"
        [hint]="isNew() ? '10 caractères minimum.' : ''"
        [required]="true"
        [control]="password"
      />
    </div>
    @if (!isNew() && config().emails) {
      <p class="forgot"><a href="/mot-de-passe-oublie" target="_blank">Mot de passe oublié ? (nouvel onglet)</a></p>
    }
    @if (config().googleLogin) {
      <app-google-button [next]="next()" (leaving)="leaving.emit()" />
    }
  `,
})
export class AccountStep {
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
