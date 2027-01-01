import { Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { RequestService } from '../../../core/services/request.service';
import { errorMessage } from '../../../core/error-message';
import { SectionName } from '../../../core/describe';
import { formatAmount, formatDate } from '../../../core/format';
import { PAYMENT_STATUSES, describeStatus } from '../../../core/workflow';
import { BadgeComponent } from '../../../shared/badge/badge.component';
import { DialogService } from '../../../shared/dialog.service';
import { DropzoneComponent } from '../../../shared/dropzone/dropzone.component';
import { FieldComponent } from '../../../shared/field/field.component';
import { LoadStateComponent } from '../../../shared/load-state/load-state.component';
import { Row, SummaryListComponent } from '../../../shared/summary-list/summary-list.component';
import { ToastService } from '../../../shared/toast.service';
import { ConversationComponent } from '../../conversation/conversation.component';
import { DetailCardsComponent } from '../../detail-cards/detail-cards.component';
import { DocumentListComponent } from '../../document-list/document-list.component';
import { TimelineComponent } from '../../timeline/timeline.component';
import { TrackerComponent } from '../../tracker/tracker.component';
import { CustomerStore } from '../customer.store';

@Component({
  selector: 'app-customer-request-details',
  imports: [BadgeComponent, ConversationComponent, DetailCardsComponent, DocumentListComponent, DropzoneComponent, FieldComponent, LoadStateComponent, ReactiveFormsModule, RouterLink, SummaryListComponent, TimelineComponent, TrackerComponent],
  host: { class: 'page' },
  templateUrl: './request-details.component.html',
  styleUrl: './request-details.component.css',
})
export class CustomerRequestDetailsComponent {
  /** Référence, lue dans l'adresse. */
  readonly reference = input.required<string>();

  private readonly requestService = inject(RequestService);
  protected readonly resource = this.requestService.watch(this.reference);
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
  private readonly upload = viewChild(DropzoneComponent);
  private readonly store = inject(CustomerStore);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);

  protected confirmSubmit(): void {
    this.dialogs.open({
      title: 'Envoyer cette demande ?',
      text: 'Notre équipe pourra alors l’examiner. Vous ne pourrez plus la modifier.',
      confirmLabel: 'Envoyer',
      onConfirm: async () => {
        const { awaitingEmail } = await this.requestService.submit(this.reference());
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
        await this.requestService.deleteDraft(this.reference());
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
      await (isAnswer ? this.requestService.answer(this.reference(), text, file) : this.requestService.comment(this.reference(), text));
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
