import { Component, ElementRef, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { PaymentService } from '../../../core/services/payment.service';
import { PAYMENT_METHODS } from '../../../core/catalog';
import { ConfigStore } from '../../../core/config.store';
import { formatAmount, formatDateTime, formatDay, isSameAmount, parseAmount, today } from '../../../core/format';
import { PaymentSubmission } from '../../../core/models';
import { planName } from '../../../core/plans';
import * as rules from '../../../core/rules';
import { PAYMENT_STATUSES, describeStatus } from '../../../core/workflow';
import { BadgeComponent } from '../../../shared/badge/badge.component';
import { CopyButtonComponent } from '../../../shared/copy-button/copy-button.component';
import { DialogService } from '../../../shared/dialog.service';
import { DropzoneComponent } from '../../../shared/dropzone/dropzone.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { FieldComponent } from '../../../shared/field/field.component';
import { focusFirstError, reveal } from '../../../shared/forms';
import { IconComponent } from '../../../shared/icon/icon.component';
import { LoadStateComponent } from '../../../shared/load-state/load-state.component';
import { canMove } from '../../../shared/motion';
import { Row, SummaryListComponent } from '../../../shared/summary-list/summary-list.component';
import { ToastService } from '../../../shared/toast.service';
import { DocumentActionComponent } from '../../document-action/document-action.component';
import { toRow } from '../../document-row';
import { CustomerStore } from '../customer.store';

interface Instruction {
  label: string;
  value: string | null;
  placeholder?: string;
  help?: string;
  isKey?: boolean;
}

/** Instructions de paiement, envoi du justificatif et historique. */
@Component({
  selector: 'app-customer-payments',
  imports: [BadgeComponent, CopyButtonComponent, DocumentActionComponent, DropzoneComponent, EmptyStateComponent, FieldComponent, IconComponent, LoadStateComponent, ReactiveFormsModule, RouterLink, SummaryListComponent],
  host: { class: 'page' },
  templateUrl: './payments.component.html',
  styleUrl: './payments.component.css',
})
export class CustomerPaymentsComponent {
  /** Demande à afficher, lue dans l'adresse. */
  readonly ref = input<string>();

  protected readonly store = inject(CustomerStore);
  protected readonly plans = inject(ConfigStore).plans;
  private readonly config = inject(ConfigStore).config;
  private readonly payment = computed(() => this.config().payment);
  protected readonly planName = planName;
  protected readonly statuses = PAYMENT_STATUSES;
  protected readonly describe = describeStatus;
  protected readonly amount = formatAmount;
  protected readonly dateTime = formatDateTime;
  protected readonly today = today();
  protected readonly methods = PAYMENT_METHODS;

  protected readonly request = computed(() => {
    const orders = this.store.orders();
    return orders.find(({ reference }) => reference === this.ref()) ?? orders.find(({ status }) => status === 'AWAITING_PAYMENT') ?? orders.at(0);
  });
  private readonly reference = computed(() => this.request()?.reference);
  protected readonly canSubmit = computed(() => this.request()?.actions.includes('SUBMIT_PROOF') ?? false);
  protected readonly lastReason = computed(() => this.request()?.payment.submissions.at(-1)?.rejectionReason);
  protected readonly isIncomplete = computed(() => this.payment().bankDetails.some(({ value }) => !value));
  protected readonly instructions = computed((): Instruction[] => {
    const payment = this.request()?.payment;
    if (!payment) return [];
    return [
      { label: 'Référence de paiement', value: payment.reference, help: 'Indiquez cette référence dans le motif de votre virement, si votre banque le permet.', isKey: true },
      { label: 'Montant à payer', value: payment.amount === null ? null : formatAmount(payment.amount), placeholder: 'À confirmer avec notre équipe' },
      ...this.payment().bankDetails,
    ];
  });
  protected readonly history = computed(() => {
    const request = this.request();
    if (!request) return [];
    return [...request.payment.submissions].reverse().map((submission) => {
      const file = request.documents.find(({ id }) => id === submission.documentId);
      return { submission, row: file && toRow(file, request), facts: factsOf(submission) };
    });
  });

  protected readonly form = inject(NonNullableFormBuilder).group({
    method: PAYMENT_METHODS[0].value,
    paidOn: ['', rules.notFuture],
    transferReference: '',
    accountHolder: '',
    paidAmount: ['', rules.amount],
    comment: '',
  });
  protected readonly status = signal('');
  private readonly amountText = toSignal(this.form.controls.paidAmount.valueChanges, { initialValue: '' });
  protected readonly paid = computed(() => parseAmount(this.amountText()));
  protected readonly isDifferent = computed(() => {
    const expected = this.request()?.payment.amount ?? null;
    const paid = this.paid();
    return expected !== null && paid !== null && !Number.isNaN(paid) && !isSameAmount(expected, paid);
  });
  protected readonly isAmountConfirmed = signal(false);
  protected readonly needsConfirmation = signal(false);
  protected readonly isConfirmed = signal(false);

  private readonly upload = viewChild(DropzoneComponent);
  private readonly state = viewChild<ElementRef<HTMLElement>>('state');
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly paymentService = inject(PaymentService);
  private readonly dialogs = inject(DialogService);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);

  constructor() {
    // Une autre commande : on ne garde ni la saisie ni le fichier de la précédente.
    effect(() => {
      this.reference();
      this.clear();
      this.isConfirmed.set(false);
    });
    // Un nouveau montant demande une nouvelle confirmation.
    effect(() => {
      this.amountText();
      this.isAmountConfirmed.set(false);
    });
  }

  /** Un même fichier (nom et taille) ne peut pas être envoyé deux fois pour une demande. */
  protected readonly refuseDuplicate = (file: File): string =>
    this.request()?.documents.some(({ type, name, size }) => type === 'PAYMENT_PROOF' && name === file.name && size === file.size)
      ? 'Ce fichier a déjà été envoyé pour cette demande. Choisissez un autre justificatif.'
      : '';

  protected select(reference: string): void {
    void this.router.navigate([], { queryParams: { ref: reference } });
  }

  protected submit(): void {
    const request = this.request();
    const upload = this.upload();
    if (!request || !upload) return;
    this.status.set(reveal(Object.values(this.form.controls)));
    if (this.status()) focusFirstError(this.element);
    const isAmountSettled = !this.isDifferent() || this.isAmountConfirmed();
    this.needsConfirmation.set(!isAmountSettled);
    const hasFile = upload.validate();
    const file = upload.file();
    if (!hasFile || !file || this.status() || !isAmountSettled) return;

    this.dialogs.open({
      title: 'Envoyer ce justificatif ?',
      text: `« ${file.name} » sera transmis à notre équipe pour la demande ${request.reference}.`,
      confirmLabel: 'Confirmer l’envoi',
      onConfirm: async () => {
        const { paidOn, ...values } = this.form.getRawValue();
        await this.paymentService.submitProof(request.reference, { ...values, paidOn: paidOn || null, paidAmount: this.paid() }, file);
        this.clear();
        this.isConfirmed.set(true);
        this.store.reload();
        this.toasts.show('Votre justificatif est enregistré. Il attend une vérification par notre équipe.');
        // Après la fermeture de la fenêtre, qui rend le focus et peut déplacer la page.
        setTimeout(() => this.state()?.nativeElement.scrollIntoView({ block: 'center', behavior: canMove() ? 'smooth' : 'auto' }));
      },
    });
  }

  private clear(): void {
    this.form.reset();
    this.upload()?.file.set(null);
    this.status.set('');
    this.needsConfirmation.set(false);
  }
}

const factsOf = (submission: PaymentSubmission): Row[] => [
  ['Date du paiement', submission.paidOn && formatDay(submission.paidOn)],
  ['Moyen de paiement', PAYMENT_METHODS.find(({ value }) => value === submission.method)?.label],
  ['Référence du virement', submission.transferReference],
  ['Titulaire du compte', submission.accountHolder],
  ['Montant versé', submission.paidAmount !== null && formatAmount(submission.paidAmount)],
  ['Commentaire', submission.comment],
  ['Motif du refus', submission.rejectionReason],
];
