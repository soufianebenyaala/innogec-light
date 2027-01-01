import { Component, DestroyRef, inject, signal } from '@angular/core';

import { errorMessage } from '../core/auth';
import { SessionStore } from '../core/session.store';
import { Icon } from '../shared/icon';
import { Toasts } from '../shared/toasts';

/** Rappel affiché dans l'espace client tant que l'e-mail de connexion n'est pas confirmé. */
@Component({
  selector: 'app-email-banner',
  imports: [Icon],
  template: `
    <div class="email-banner">
      <app-icon name="alert" />
      <p>
        <strong>Confirmez votre adresse e-mail.</strong>
        Ouvrez le lien envoyé à {{ session.account()?.email }}. Notre équipe reçoit vos demandes une fois l’adresse confirmée.
      </p>
      <button class="link-button" type="button" [disabled]="isBusy()" (click)="resend()">Renvoyer l’e-mail</button>
    </div>
  `,
})
export class EmailBanner {
  protected readonly session = inject(SessionStore);
  protected readonly isBusy = signal(false);
  private readonly toasts = inject(Toasts);

  constructor() {
    // Le lien s'ouvre souvent dans un autre onglet : au retour sur celui-ci, le rappel disparaît.
    const update = () => {
      if (!document.hidden) void this.session.update();
    };
    document.addEventListener('visibilitychange', update);
    inject(DestroyRef).onDestroy(() => document.removeEventListener('visibilitychange', update));
  }

  protected async resend(): Promise<void> {
    this.isBusy.set(true);
    try {
      await this.session.resendConfirmation();
      this.toasts.show('Un nouvel e-mail est envoyé.');
    } catch (error) {
      this.toasts.show(errorMessage(error), 'danger');
    } finally {
      this.isBusy.set(false);
    }
  }
}
