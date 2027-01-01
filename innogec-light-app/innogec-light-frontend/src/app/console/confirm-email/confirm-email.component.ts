import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { errorMessage } from '../../core/error-message';
import { SessionStore } from '../../core/session.store';
import { AuthPageComponent } from '../auth-page/auth-page.component';

/** Ouverte depuis l'e-mail. Un clic est demandé, car certaines messageries ouvrent seules les liens pour les contrôler. */
@Component({
  selector: 'app-confirm-email',
  imports: [AuthPageComponent, RouterLink],
  templateUrl: './confirm-email.component.html',
  styleUrl: './confirm-email.component.css',
})
export class ConfirmEmailComponent {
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
