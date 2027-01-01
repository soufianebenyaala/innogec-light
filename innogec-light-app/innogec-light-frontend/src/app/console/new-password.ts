import { Component, ElementRef, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { errorMessage } from '../core/auth';
import * as rules from '../core/rules';
import { SessionStore } from '../core/session.store';
import { Field } from '../shared/field';
import { focusFirstError, reveal } from '../shared/forms';
import { AuthPage } from './auth-page';

/** Ouverte depuis l'e-mail. Le jeton est après « # » : le navigateur ne l'envoie à aucun serveur en ouvrant la page. */
@Component({
  selector: 'app-new-password',
  imports: [AuthPage, Field, ReactiveFormsModule, RouterLink],
  template: `
    <app-auth-page>
      @if (isDone()) {
        <h1>Votre mot de passe est changé</h1>
        <p role="status">Vos appareils ont été déconnectés. Connectez-vous avec votre nouveau mot de passe.</p>
        <a class="button button--primary" routerLink="/connexion">Se connecter</a>
      } @else {
        <h1>Nouveau mot de passe</h1>
        <form novalidate (submit)="$event.preventDefault(); submit()">
          <app-field
            fieldId="password"
            label="Nouveau mot de passe"
            type="password"
            autocomplete="new-password"
            hint="10 caractères minimum."
            [required]="true"
            [control]="password"
          />
          <p class="form-status" role="alert">{{ status() }}</p>
          <button class="button button--primary" type="submit" [disabled]="isBusy()">Enregistrer</button>
        </form>
        <a class="text-link" routerLink="/mot-de-passe-oublie">Demander un nouveau lien</a>
      }
    </app-auth-page>
  `,
})
export class NewPassword {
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
