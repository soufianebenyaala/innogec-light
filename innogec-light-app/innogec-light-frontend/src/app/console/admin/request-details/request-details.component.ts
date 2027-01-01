import { Component, computed, effect, inject, input, resource, signal } from '@angular/core';
import { FormControl } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AdminService } from '../../../core/services/admin.service';
import { DocumentService } from '../../../core/services/document.service';
import { PAYMENT_METHODS } from '../../../core/catalog';
import { ConfigStore } from '../../../core/config.store';
import { errorMessage } from '../../../core/error-message';
import { SectionName } from '../../../core/describe';
import { fileTypeLabel } from '../../../core/files';
import { formatAmount, formatDate, formatDateTime, formatDay, formatSize, isSameAmount, parseAmount } from '../../../core/format';
import { AdminAction, RequestStatus } from '../../../core/models';
import { planName } from '../../../core/plans';
import * as rules from '../../../core/rules';
import { ADMIN_ACTIONS, PAYMENT_STATUSES, REQUEST_STATUSES } from '../../../core/workflow';
import { BadgeComponent } from '../../../shared/badge/badge.component';
import { DialogField, DialogService } from '../../../shared/dialog.service';
import { FieldComponent } from '../../../shared/field/field.component';
import { IconComponent } from '../../../shared/icon/icon.component';
import { LoadStateComponent } from '../../../shared/load-state/load-state.component';
import { Row, SummaryListComponent } from '../../../shared/summary-list/summary-list.component';
import { ToastService } from '../../../shared/toast.service';
import { ConversationComponent } from '../../conversation/conversation.component';
import { DetailCardsComponent } from '../../detail-cards/detail-cards.component';
import { DocumentListComponent } from '../../document-list/document-list.component';
import { DocumentOpenerService } from '../../document-opener.service';
import { TimelineComponent } from '../../timeline/timeline.component';
import { TrackerComponent } from '../../tracker/tracker.component';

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
  imports: [BadgeComponent, ConversationComponent, DetailCardsComponent, DocumentListComponent, FieldComponent, IconComponent, LoadStateComponent, RouterLink, SummaryListComponent, TimelineComponent, TrackerComponent],
  host: { class: 'page' },
  templateUrl: './request-details.component.html',
  styleUrl: './request-details.component.css',
})
export class AdminRequestDetailsComponent {
  /** Référence, lue dans l'adresse. */
  readonly reference = input.required<string>();

  private readonly adminService = inject(AdminService);
  protected readonly resource = this.adminService.watchRequest(this.reference);
  protected readonly request = computed(() => (this.resource.hasValue() ? this.resource.value() : null));
  protected readonly opener = inject(DocumentOpenerService);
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
    loader: () => this.documentService.download(this.proof()!),
  });
  protected readonly imageUrl = signal('');

  protected readonly comment = new FormControl('', { nonNullable: true });
  protected readonly internal = new FormControl('', { nonNullable: true });
  protected readonly isBusy = signal(false);
  private readonly documentService = inject(DocumentService);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);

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
        await this.adminService.decide(this.reference(), id, reason ? `${reason}. ${message}` : message, parseAmount(amount));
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
      await (isInternal ? this.adminService.addInternalComment(this.reference(), text) : this.adminService.comment(this.reference(), text));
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
