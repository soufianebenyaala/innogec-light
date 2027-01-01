import { Component, DestroyRef, inject, signal } from '@angular/core';

import { errorMessage } from '../../core/error-message';
import { SessionStore } from '../../core/session.store';
import { IconComponent } from '../../shared/icon/icon.component';
import { ToastService } from '../../shared/toast.service';

/** Rappel affiché dans l'espace client tant que l'e-mail de connexion n'est pas confirmé. */
@Component({
  selector: 'app-email-banner',
  imports: [IconComponent],
  templateUrl: './email-banner.component.html',
  styleUrl: './email-banner.component.css',
})
export class EmailBannerComponent {
  protected readonly session = inject(SessionStore);
  protected readonly isBusy = signal(false);
  private readonly toasts = inject(ToastService);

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
