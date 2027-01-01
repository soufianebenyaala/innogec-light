import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { errorMessage } from '../core/auth';
import { SessionStore } from '../core/session.store';
import { AuthPage } from './auth-page';

/** Ouverte depuis l'e-mail. Un clic est demandé, car certaines messageries ouvrent seules les liens pour les contrôler. */
@Component({
  selector: 'app-confirm-email',
  imports: [AuthPage, RouterLink],
  template: `
    <app-auth-page>
      @if (isDone()) {
        <h1>Votre adresse est confirmée</h1>
        <p role="status">Si vous aviez envoyé une demande, notre équipe vient de la recevoir.</p>
        <a class="button button--primary" [routerLink]="session.home()">Accéder à mon espace client</a>
      } @else {
        <h1>Confirmez votre adresse</h1>
        <p class="page-head__lead">Votre demande part à notre équipe dès que votre adresse est confirmée.</p>
        <p class="form-status" role="alert">{{ status() }}</p>
        @if (isRefused()) {
          <p>Ouvrez votre espace client pour recevoir un nouvel e-mail, si votre adresse n’est pas déjà confirmée.</p>
          <a class="button button--primary" [routerLink]="session.home()">Accéder à mon espace client</a>
        } @else {
          <button class="button button--primary" type="button" [disabled]="isBusy()" (click)="confirm()">Confirmer mon adresse</button>
        }
      }
    </app-auth-page>
  `,
})
export class ConfirmEmail {
  protected readonly session = inject(SessionStore);
  protected readonly status = signal('');
  protected readonly isBusy = signal(false);
  protected readonly isRefused = signal(false);
  protected readonly isDone = computed(() => this.isConfirmed() || Boolean(this.session.account()?.emailVerified));
  private readonly isConfirmed = signal(false);
  private readonly token = inject(ActivatedRoute).snapshot.fragment ?? '';

  protected async confirm(): Promise<void> {
    this.isBusy.set(true);
    this.status.set('');
    try {
      await this.session.confirmEmail(this.token);
      this.isConfirmed.set(true);
    } catch (error) {
      this.status.set(errorMessage(error));
      this.isRefused.set((error as { status?: number }).status === 410);
    } finally {
      this.isBusy.set(false);
    }
  }
}
