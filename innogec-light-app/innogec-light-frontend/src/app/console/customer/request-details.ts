import { Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { Api, liveResource } from '../../core/api';
import { errorMessage } from '../../core/auth';
import { SectionName } from '../../core/describe';
import { formatAmount, formatDate } from '../../core/format';
import { SubscriptionRequest } from '../../core/models';
import { PAYMENT_STATUSES, describeStatus } from '../../core/workflow';
import { Badge } from '../../shared/badge';
import { Dialogs } from '../../shared/dialog';
import { Dropzone } from '../../shared/dropzone';
import { Field } from '../../shared/field';
import { LoadState } from '../../shared/load-state';
import { Row, SummaryList } from '../../shared/summary-list';
import { Toasts } from '../../shared/toasts';
import { Conversation } from '../conversation';
import { DetailCards } from '../detail-cards';
import { DocumentList } from '../documents';
import { Timeline } from '../timeline';
import { Tracker } from '../tracker';
import { CustomerStore } from './customer-area';

@Component({
  selector: 'app-customer-request-details',
  imports: [Badge, Conversation, DetailCards, DocumentList, Dropzone, Field, LoadState, ReactiveFormsModule, RouterLink, SummaryList, Timeline, Tracker],
  host: { class: 'page' },
  template: `
    <nav class="breadcrumb" aria-label="Fil d’Ariane"><a routerLink="/espace/demandes">Mes demandes</a></nav>
    <app-load-state [resource]="resource" missingTitle="Demande introuvable" missingText="Cette référence n’existe pas dans votre espace.">
      <a class="button button--outline" routerLink="/espace/demandes">Voir mes demandes</a>
    </app-load-state>
    @if (request(); as request) {
      <div class="page-head">
        <div>
          <h1>Demande {{ request.reference }}</h1>
          <p class="page-head__lead">{{ request.form.organization }}, créée le {{ date(request.createdAt) }}</p>
        </div>
      </div>
      <section class="panel status-card" aria-label="Statut actuel">
        <app-badge [status]="describe(request)" />
        <p class="status-card__text">{{ describe(request).text }}</p>
        @if (teamMessage(); as message) {
          <div class="callout callout--warning">
            <strong>Message de notre équipe</strong>
            <p>{{ message }}</p>
          </div>
        }
        <p class="status-card__next"><strong>Et maintenant ? </strong>{{ describe(request).next }}</p>
        <div class="actions">
          @switch (request.status) {
            @case ('DRAFT') {
              @if (!request.awaitingEmail) {
                <button class="button button--primary" type="button" (click)="confirmSubmit()">Envoyer la demande</button>
              }
              <a class="button button--outline" routerLink="/" [queryParams]="{ brouillon: request.reference }" fragment="demande">Modifier</a>
              <button class="link-button" type="button" (click)="confirmDelete()">Supprimer le brouillon</button>
            }
            @case ('AWAITING_PAYMENT') {
              <a class="button button--primary" routerLink="/espace/paiements" [queryParams]="{ ref: request.reference }">Voir les instructions de paiement</a>
            }
            @case ('INFO_REQUESTED') {
              <a class="button button--primary" [routerLink]="[]" fragment="echanges">Répondre</a>
            }
          }
        </div>
      </section>
      <section class="panel" aria-label="Avancement"><app-tracker [request]="request" /></section>
      <div class="split">
        <div class="split__main">
          <section class="panel" id="echanges">
            <h2>Échanges avec notre équipe</h2>
            <app-conversation viewer="CUSTOMER" [request]="request" />
            @if (request.status !== 'DRAFT') {
              <form class="reply" novalidate (submit)="$event.preventDefault(); reply()">
                <app-field fieldId="reply" type="textarea" [maxlength]="4000" [label]="isAnswer() ? 'Votre réponse' : 'Ajouter un commentaire'" [control]="text" />
                @if (isAnswer()) {
                  <div class="field">
                    <p class="field__title">Document (facultatif)</p>
                    <app-dropzone fieldId="reply-document" label="Document à joindre, facultatif" />
                  </div>
                }
                <button class="button button--primary" type="submit" [disabled]="isBusy()">{{ isAnswer() ? 'Envoyer ma réponse' : 'Envoyer le commentaire' }}</button>
              </form>
            }
          </section>
          <app-detail-cards [request]="request" [names]="sections" />
        </div>
        <div class="split__side">
          <section class="panel">
            <h2>Paiement</h2>
            <p><app-badge [status]="paymentStatuses[request.paymentStatus]" /></p>
            <app-summary-list [rows]="paymentRows()" />
            @if (request.payment.requestedAt) {
              <a class="text-link" routerLink="/espace/paiements" [queryParams]="{ ref: request.reference }">Voir le paiement</a>
            }
          </section>
          <section class="panel">
            <h2>Documents</h2>
            <app-document-list [request]="request" />
          </section>
          <section class="panel">
            <h2>Historique</h2>
            <app-timeline [request]="request" />
          </section>
        </div>
      </div>
    }
  `,
})
export class CustomerRequestDetails {
  /** Référence, lue dans l'adresse. */
  readonly reference = input.required<string>();

  protected readonly resource = liveResource<SubscriptionRequest>(() => `/api/requests/${this.reference()}`);
  protected readonly request = computed(() => (this.resource.hasValue() ? this.resource.value() : null));
  protected readonly describe = describeStatus;
  protected readonly paymentStatuses = PAYMENT_STATUSES;
  protected readonly date = formatDate;
  protected readonly sections: SectionName[] = ['subscription', 'organization', 'contact', 'configuration', 'message'];
  protected readonly isAnswer = computed(() => this.request()?.status === 'INFO_REQUESTED');
  /** Le motif ou la question de l'équipe reste visible tant que le client doit agir. */
  protected readonly teamMessage = computed(() => {
    const request = this.request();
    if (!request || (!['INFO_REQUESTED', 'REJECTED'].includes(request.status) && request.paymentStatus !== 'REJECTED')) return '';
    return [...request.timeline].reverse().find(({ by, message }) => by === 'ADMIN' && message)?.message ?? '';
  });
  protected readonly paymentRows = computed((): Row[] => {
    const payment = this.request()?.payment;
    if (!payment?.requestedAt) return [];
    return [
      ['Référence', payment.reference],
      ['Montant', formatAmount(payment.amount)],
      ['Justificatifs envoyés', payment.submissions.length > 0 && String(payment.submissions.length)],
    ];
  });

  protected readonly text = new FormControl('', { nonNullable: true });
  protected readonly isBusy = signal(false);
  private readonly upload = viewChild(Dropzone);
  private readonly api = inject(Api);
  private readonly store = inject(CustomerStore);
  private readonly dialogs = inject(Dialogs);
  private readonly toasts = inject(Toasts);
  private readonly router = inject(Router);

  protected confirmSubmit(): void {
    this.dialogs.open({
      title: 'Envoyer cette demande ?',
      text: 'Notre équipe pourra alors l’examiner. Vous ne pourrez plus la modifier.',
      confirmLabel: 'Envoyer',
      onConfirm: async () => {
        const { awaitingEmail } = await this.api.submit(this.reference());
        this.reload(awaitingEmail ? 'Confirmez votre e-mail pour que la demande parte.' : 'Votre demande est envoyée.');
      },
    });
  }

  protected confirmDelete(): void {
    this.dialogs.open({
      title: 'Supprimer ce brouillon ?',
      text: 'Cette suppression est définitive.',
      confirmLabel: 'Supprimer',
      danger: true,
      onConfirm: async () => {
        await this.api.deleteDraft(this.reference());
        this.store.reload();
        await this.router.navigate(['/espace/demandes']);
        this.toasts.show('Le brouillon est supprimé.');
      },
    });
  }

  protected async reply(): Promise<void> {
    if (this.isBusy()) return;
    const text = this.text.value.trim();
    const file = this.upload()?.file() ?? null;
    if (!text && !file) {
      this.text.markAsTouched();
      this.text.setErrors({ message: 'Écrivez votre message avant de l’envoyer.' });
      return;
    }
    const isAnswer = this.isAnswer();
    this.isBusy.set(true);
    try {
      await (isAnswer ? this.api.answer(this.reference(), text, file) : this.api.comment(this.reference(), text));
      this.text.reset();
      this.upload()?.file.set(null);
      this.reload(isAnswer ? 'Votre réponse est enregistrée.' : 'Votre commentaire est ajouté.');
    } catch (error) {
      this.toasts.show(errorMessage(error), 'danger');
    } finally {
      this.isBusy.set(false);
    }
  }

  private reload(message: string): void {
    this.resource.reload();
    this.store.reload();
    this.toasts.show(message);
  }
}
