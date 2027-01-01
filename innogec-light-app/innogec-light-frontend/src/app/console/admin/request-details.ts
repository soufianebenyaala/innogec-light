import { Component, computed, effect, inject, input, resource, signal } from '@angular/core';
import { FormControl } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { Api, liveResource } from '../../core/api';
import { PAYMENT_METHODS } from '../../core/catalog';
import { ConfigStore } from '../../core/config.store';
import { errorMessage } from '../../core/auth';
import { SectionName } from '../../core/describe';
import { fileTypeLabel } from '../../core/files';
import { formatAmount, formatDate, formatDateTime, formatDay, formatSize, isSameAmount, parseAmount } from '../../core/format';
import { AdminAction, RequestStatus, SubscriptionRequest } from '../../core/models';
import { planName } from '../../core/plans';
import * as rules from '../../core/rules';
import { ADMIN_ACTIONS, PAYMENT_STATUSES, REQUEST_STATUSES } from '../../core/workflow';
import { Badge } from '../../shared/badge';
import { DialogField, Dialogs } from '../../shared/dialog';
import { Field } from '../../shared/field';
import { Icon } from '../../shared/icon';
import { LoadState } from '../../shared/load-state';
import { Row, SummaryList } from '../../shared/summary-list';
import { Toasts } from '../../shared/toasts';
import { Conversation } from '../conversation';
import { DetailCards } from '../detail-cards';
import { DocumentList, DocumentOpener } from '../documents';
import { Timeline } from '../timeline';
import { Tracker } from '../tracker';

const HINTS: Partial<Record<RequestStatus, string>> = {
  AWAITING_PAYMENT: 'La suite dépend du client : il doit envoyer son justificatif de paiement.',
  INFO_REQUESTED: 'La suite dépend du client : il doit répondre à votre demande.',
  COMPLETED: 'Cette demande est terminée. Aucune action n’est possible.',
  REJECTED: 'Cette demande est refusée. Aucune action n’est possible.',
};

const BUTTONS = { primary: 'button--primary', danger: 'button--danger-outline', outline: 'button--outline' };

/** Examen d'une demande par l'administration. */
@Component({
  selector: 'app-admin-request-details',
  imports: [Badge, Conversation, DetailCards, DocumentList, Field, Icon, LoadState, RouterLink, SummaryList, Timeline, Tracker],
  host: { class: 'page' },
  template: `
    <nav class="breadcrumb" aria-label="Fil d’Ariane"><a routerLink="/administration/demandes">Demandes</a></nav>
    <app-load-state [resource]="resource" missingTitle="Demande introuvable" missingText="Cette référence n’existe pas.">
      <a class="button button--outline" routerLink="/administration/demandes">Voir les demandes</a>
    </app-load-state>
    @if (request(); as request) {
      <div class="page-head">
        <div>
          <h1>Demande {{ request.reference }}</h1>
          <p class="page-head__lead">{{ request.form.organization }}, plan {{ planName(plans(), request.planId) }}, envoyée le {{ date(request.submittedAt!) }}</p>
        </div>
        <p><app-badge [status]="statuses[request.status]" /></p>
      </div>
      <section class="panel decision">
        <h2>Décision</h2>
        @if (hints[request.status]; as hint) {
          <p class="callout">{{ hint }}</p>
        }
        <div class="actions">
          @for (button of buttons(); track button.id) {
            <button class="button {{ button.style }}" type="button" (click)="open(button.id)"><app-icon [name]="button.icon" /><span>{{ button.label }}</span></button>
          }
        </div>
        <p class="help">Vos décisions changent le statut de la demande et préviennent le client. Elles ne contrôlent aucune opération bancaire et n’activent aucune instance.</p>
      </section>
      <section class="panel" aria-label="Avancement"><app-tracker [request]="request" /></section>
      <div class="split">
        <div class="split__main">
          <section class="panel">
            <div class="panel__head">
              <h2>Paiement</h2>
              <app-badge [status]="paymentStatuses[request.paymentStatus]" />
            </div>
            <app-summary-list [rows]="paymentRows()" />
            @if (hasGap()) {
              <p class="callout callout--warning">Le montant déclaré est différent du montant demandé.</p>
            }
            <h3>Justificatif</h3>
            @if (proof(); as proof) {
              <p>{{ proof.name }}, {{ typeLabel(proof.mime) }}, {{ size(proof.size) }}</p>
              @if (proof.sample) {
                <p class="callout" id="proof-unavailable">Donnée fictive de démonstration : aucun fichier n’est joint.</p>
              } @else {
                @if (imageUrl()) {
                  <img class="proof-image" [src]="imageUrl()" alt="Justificatif envoyé par le client" />
                }
                <button class="button button--outline" id="proof-open" type="button" (click)="opener.open(proof)">Ouvrir le justificatif</button>
              }
            } @else {
              <p>Le client n’a pas encore envoyé de justificatif.</p>
            }
          </section>
          <section class="panel">
            <h2>Échanges avec le client</h2>
            <app-conversation viewer="ADMIN" [request]="request" />
            <form class="reply" novalidate (submit)="$event.preventDefault(); send(false)">
              <app-field fieldId="comment" label="Message visible par le client" type="textarea" [maxlength]="4000" [control]="comment" />
              <button class="button button--outline" type="submit" [disabled]="isBusy()">Envoyer au client</button>
            </form>
          </section>
          <app-detail-cards [request]="request" [names]="sections" />
        </div>
        <div class="split__side">
          <section class="panel internal">
            <div class="panel__head">
              <h2>Commentaires internes</h2>
              <span class="tag tag--private"><app-icon name="lock" />Privé</span>
            </div>
            <p class="help">Le client ne les voit jamais.</p>
            <ul class="internal__list">
              @for (item of request.internalComments; track $index) {
                <li>
                  <p>{{ item.text }}</p>
                  <span class="muted">{{ dateTime(item.at) }}</span>
                </li>
              } @empty {
                <li class="muted">Aucun commentaire interne.</li>
              }
            </ul>
            <form class="reply" novalidate (submit)="$event.preventDefault(); send(true)">
              <app-field fieldId="internal" label="Nouveau commentaire interne" type="textarea" [rows]="2" [maxlength]="4000" [control]="internal" />
              <button class="button button--outline" type="submit" [disabled]="isBusy()">Ajouter</button>
            </form>
          </section>
          <section class="panel">
            <h2>Documents</h2>
            <app-document-list [request]="request" [withInstructions]="false" />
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
export class AdminRequestDetails {
  /** Référence, lue dans l'adresse. */
  readonly reference = input.required<string>();

  protected readonly resource = liveResource<SubscriptionRequest>(() => `/api/admin/requests/${this.reference()}`);
  protected readonly request = computed(() => (this.resource.hasValue() ? this.resource.value() : null));
  protected readonly opener = inject(DocumentOpener);
  private readonly config = inject(ConfigStore);
  protected readonly plans = this.config.plans;
  protected readonly planName = planName;
  protected readonly statuses = REQUEST_STATUSES;
  protected readonly paymentStatuses = PAYMENT_STATUSES;
  protected readonly hints = HINTS;
  protected readonly sections: SectionName[] = ['organization', 'contact', 'subscription', 'configuration', 'message'];
  protected readonly date = formatDate;
  protected readonly dateTime = formatDateTime;
  protected readonly size = formatSize;
  protected readonly typeLabel = fileTypeLabel;

  protected readonly buttons = computed(() =>
    ((this.request()?.actions ?? []) as AdminAction[]).map((id) => ({ id, label: ADMIN_ACTIONS[id].label, icon: ADMIN_ACTIONS[id].icon, style: BUTTONS[ADMIN_ACTIONS[id].style] })),
  );
  private readonly submission = computed(() => this.request()?.payment.submissions.at(-1));
  protected readonly proof = computed(() => this.request()?.documents.find(({ id }) => id === this.submission()?.documentId));
  protected readonly hasGap = computed(() => {
    const requested = this.request()?.payment.amount ?? null;
    const paid = this.submission()?.paidAmount ?? null;
    return requested !== null && paid !== null && !isSameAmount(requested, paid);
  });
  protected readonly paymentRows = computed((): Row[] => {
    const payment = this.request()?.payment;
    const submission = this.submission();
    if (!payment) return [];
    return [
      ['Référence de paiement', payment.reference],
      ['Montant demandé', payment.requestedAt ? formatAmount(payment.amount) : 'Paiement pas encore demandé'],
      ['Envoyé le', submission && formatDateTime(submission.at)],
      ['Date du paiement', submission?.paidOn && formatDay(submission.paidOn)],
      ['Moyen de paiement', submission && PAYMENT_METHODS.find(({ value }) => value === submission.method)?.label],
      ['Référence du virement', submission?.transferReference],
      ['Titulaire du compte', submission?.accountHolder],
      ['Montant déclaré', submission && (submission.paidAmount === null ? 'Non précisé' : formatAmount(submission.paidAmount))],
      ['Commentaire du client', submission?.comment],
      ['Motif du dernier refus', submission?.rejectionReason],
    ];
  });

  /** L'image passe par HttpClient, pour profiter du renouvellement de la connexion. */
  private readonly image = resource({
    params: () => {
      const proof = this.proof();
      return proof && !proof.sample && proof.mime.startsWith('image/') ? proof.id : undefined;
    },
    loader: () => this.api.file(this.proof()!),
  });
  protected readonly imageUrl = signal('');

  protected readonly comment = new FormControl('', { nonNullable: true });
  protected readonly internal = new FormControl('', { nonNullable: true });
  protected readonly isBusy = signal(false);
  private readonly api = inject(Api);
  private readonly dialogs = inject(Dialogs);
  private readonly toasts = inject(Toasts);

  constructor() {
    effect((onCleanup) => {
      const url = this.image.hasValue() ? URL.createObjectURL(this.image.value()) : '';
      this.imageUrl.set(url);
      onCleanup(() => URL.revokeObjectURL(url));
    });
  }

  protected open(id: AdminAction): void {
    const action = ADMIN_ACTIONS[id];
    const fields: DialogField[] = [];
    if (id === 'REQUEST_PAYMENT') {
      const expected = this.expectedAmount();
      fields.push({
        id: 'amount',
        type: 'text',
        label: 'Montant à payer (EUR)',
        value: expected === null ? '' : String(expected).replace('.', ','),
        help: 'Facultatif tant que les tarifs ne sont pas fixés. Vide, le client lit « À confirmer ».',
        validators: [rules.amount],
      });
    }
    if (action.reasons) fields.push({ id: 'reason', type: 'select', label: 'Motif du refus', options: action.reasons, value: action.reasons[0], required: true });
    fields.push({ id: 'message', type: 'textarea', ...action.message });

    this.dialogs.open({
      title: action.label,
      text: action.intro,
      fields,
      confirmLabel: action.label,
      danger: action.style === 'danger',
      onConfirm: async ({ amount = '', reason, message }) => {
        await this.api.decide(this.reference(), id, reason ? `${reason}. ${message}` : message, parseAmount(amount));
        this.resource.reload();
        this.toasts.show(`${action.done}. Le client est prévenu.`);
      },
    });
  }

  protected async send(isInternal: boolean): Promise<void> {
    if (this.isBusy()) return;
    const control = isInternal ? this.internal : this.comment;
    const text = control.value.trim();
    if (!text) {
      control.markAsTouched();
      control.setErrors({ message: 'Écrivez votre commentaire avant de l’ajouter.' });
      return;
    }
    this.isBusy.set(true);
    try {
      await (isInternal ? this.api.addInternalComment(this.reference(), text) : this.api.commentAsAdmin(this.reference(), text));
      control.reset();
      this.resource.reload();
      this.toasts.show(isInternal ? 'Commentaire interne ajouté.' : 'Message ajouté. Le client est prévenu.');
    } catch (error) {
      this.toasts.show(errorMessage(error), 'danger');
    } finally {
      this.isBusy.set(false);
    }
  }

  /** Montant proposé : prix mensuel du plan multiplié par le nombre de mois facturés. */
  private expectedAmount(): number | null {
    const plan = this.plans().find(({ id }) => id === this.request()?.planId);
    return plan?.monthlyPrice == null ? null : plan.monthlyPrice * this.config.config().payment.monthsBilled;
  }
}
