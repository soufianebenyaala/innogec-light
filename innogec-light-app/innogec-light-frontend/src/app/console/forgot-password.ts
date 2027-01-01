import { Component, ElementRef, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { errorMessage } from '../core/auth';
import { ConfigStore } from '../core/config.store';
import * as rules from '../core/rules';
import { SessionStore } from '../core/session.store';
import { Field } from '../shared/field';
import { focusFirstError, reveal } from '../shared/forms';
import { AuthPage } from './auth-page';

@Component({
  selector: 'app-forgot-password',
  imports: [AuthPage, Field, ReactiveFormsModule, RouterLink],
  template: `
    <app-auth-page>
      <h1>Mot de passe oublié</h1>
      @if (!config().emails) {
        <p>L’envoi d’e-mails n’est pas encore disponible. Contactez notre équipe pour retrouver votre accès.</p>
      } @else if (sentTo()) {
        <p role="status">
          Si un compte existe pour <strong>{{ sentTo() }}</strong>, un e-mail vient de partir. Son lien est valable 1 heure. Pensez à vérifier vos courriers indésirables.
        </p>
        <button class="button button--outline" type="button" (click)="sentTo.set('')">Utiliser une autre adresse</button>
      } @else {
        <p class="page-head__lead">Indiquez votre e-mail de connexion. Vous recevrez un lien pour choisir un nouveau mot de passe.</p>
        <form novalidate (submit)="$event.preventDefault(); submit()">
          <app-field fieldId="email" label="E-mail" type="email" autocomplete="username" [required]="true" [control]="email" />
          <p class="form-status" role="alert">{{ status() }}</p>
          <button class="button button--primary" type="submit" [disabled]="isBusy()">Recevoir le lien</button>
        </form>
      }
      <a class="text-link" routerLink="/connexion">Retour à la connexion</a>
    </app-auth-page>
  `,
})
export class ForgotPassword {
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
