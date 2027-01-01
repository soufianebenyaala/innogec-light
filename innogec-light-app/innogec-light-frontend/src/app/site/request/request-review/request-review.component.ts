import { Component, computed, inject, input, output, viewChild } from '@angular/core';

import { Section } from '../../../core/describe';
import { Profile } from '../../../core/models';
import { SessionStore } from '../../../core/session.store';
import { SummaryListComponent } from '../../../shared/summary-list/summary-list.component';
import { AccountStepComponent } from '../account-step/account-step.component';

/** Relecture de la demande, compte à créer si besoin, puis envoi ou brouillon. */
@Component({
  selector: 'div[appRequestReview]',
  imports: [AccountStepComponent, SummaryListComponent],
  templateUrl: './request-review.component.html',
  styleUrl: './request-review.component.css',
})
export class RequestReviewComponent {
  readonly sections = input.required<Section[]>();
  /** Coordonnées saisies, pour le compte à créer. */
  readonly profile = input.required<Profile>();
  readonly isLogoLost = input(false);
  readonly isBusy = input(false);
  readonly status = input('');
  /** Vrai pour un envoi, faux pour un brouillon. */
  readonly saved = output<boolean>();
  readonly edited = output();
  /** La personne part chez Google. */
  readonly leaving = output();

  protected readonly session = inject(SessionStore);
  protected readonly isAdmin = computed(() => this.session.account()?.role === 'ADMIN');
  private readonly accountStep = viewChild(AccountStepComponent);

  /** Connecte la personne si elle ne l'est pas encore. Renvoie vrai si un compte est connecté. */
  async connect(): Promise<boolean> {
    return this.session.account() !== null || ((await this.accountStep()?.connect()) ?? false);
  }
}
