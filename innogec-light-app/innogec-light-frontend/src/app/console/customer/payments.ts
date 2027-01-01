import { Component, ElementRef, computed, effect, inject, input, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { Api } from '../../core/api';
import { PAYMENT_METHODS } from '../../core/catalog';
import { ConfigStore } from '../../core/config.store';
import { formatAmount, formatDateTime, formatDay, isSameAmount, parseAmount, today } from '../../core/format';
import { PaymentSubmission } from '../../core/models';
import { planName } from '../../core/plans';
import * as rules from '../../core/rules';
import { PAYMENT_STATUSES, describeStatus } from '../../core/workflow';
import { Badge } from '../../shared/badge';
import { CopyButton } from '../../shared/copy-button';
import { Dialogs } from '../../shared/dialog';
import { Dropzone } from '../../shared/dropzone';
import { EmptyState } from '../../shared/empty-state';
import { Field } from '../../shared/field';
import { focusFirstError, reveal } from '../../shared/forms';
import { Icon } from '../../shared/icon';
import { LoadState } from '../../shared/load-state';
import { canMove } from '../../shared/motion';
import { Row, SummaryList } from '../../shared/summary-list';
import { Toasts } from '../../shared/toasts';
import { DocumentAction, toRow } from '../documents';
import { CustomerStore } from './customer-area';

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
  imports: [Badge, CopyButton, DocumentAction, Dropzone, EmptyState, Field, Icon, LoadState, ReactiveFormsModule, RouterLink, SummaryList],
  host: { class: 'page' },
  template: `
    <div class="page-head">
      <div>
        <h1>Paiements</h1>
        <p class="page-head__lead">Consultez les instructions, puis envoyez votre justificatif.</p>
      </div>
      @if (store.orders().length > 1) {
        <div class="field page-head__picker">
          <label for="payment-picker">Commande</label>
          <select id="payment-picker" #picker (change)="select(picker.value)">
            @for (order of store.orders(); track order.reference) {
              <option [value]="order.reference" [selected]="order.reference === request()?.reference">{{ order.reference }}, plan {{ planName(plans(), order.planId) }}</option>
            }
          </select>
        </div>
      }
    </div>
    <app-load-state [resource]="store.requests" />
    @if (request(); as request) {
      <section #state class="panel payment-state" [class.is-confirmed]="isConfirmed()" aria-label="État du paiement">
        @if (isConfirmed()) {
          <span class="confirm-mark" aria-hidden="true"><app-icon name="check" /></span>
        }
        <app-badge [status]="statuses[request.paymentStatus]" />
        <p>{{ describe(request).text }}</p>
      </section>
      @if (request.paymentStatus === 'REJECTED' && lastReason()) {
        <div class="callout callout--danger">
          <strong>Motif du refus</strong>
          <p>{{ lastReason() }}</p>
        </div>
      }
      <div class="split">
        <div class="split__main">
          <section class="panel">
            <h2>Instructions de paiement</h2>
            <p>
              Effectuez votre virement avec les informations ci-dessous. Une fois le virement réalisé, ajoutez votre justificatif pour que notre équipe puisse vérifier votre
              paiement.
            </p>
            <dl class="bank-details" id="payment-details">
              @for (row of instructions(); track row.label) {
                <div class="bank-detail" [class.bank-detail--key]="row.isKey">
                  <dt>{{ row.label }}</dt>
                  <dd [class.is-placeholder]="!row.value">{{ row.value || row.placeholder || '[' + row.label + ' à renseigner]' }}</dd>
                  @if (row.help) {
                    <dd class="help">{{ row.help }}</dd>
                  }
                  @if (row.value) {
                    <dd class="bank-detail__action"><app-copy-button [label]="row.label" [text]="row.value" /></dd>
                  }
                </div>
              }
            </dl>
            @if (request.payment.instructions) {
              <div class="callout">
                <strong>Précisions de notre équipe</strong>
                <p>{{ request.payment.instructions }}</p>
              </div>
            }
            @if (isIncomplete()) {
              <p class="callout callout--warning" id="payment-placeholder-note">Coordonnées bancaires à renseigner par Innosoft. N’effectuez aucun virement.</p>
            }
          </section>
          @if (canSubmit()) {
            <section class="panel">
              <h2>Envoyer mon justificatif</h2>
              <form id="proof-form" [formGroup]="form" novalidate (ngSubmit)="submit()">
                <app-dropzone
                  fieldId="proof-input"
                  label="Justificatif de paiement, obligatoire"
                  missingMessage="Ajoutez votre justificatif de paiement pour continuer."
                  [refuse]="refuseDuplicate"
                />
                <h3>Informations sur le paiement</h3>
                <p class="muted">Facultatif, mais utile pour retrouver votre règlement plus vite.</p>
                <div class="fields">
                  <app-field fieldId="method" label="Moyen de paiement" type="select" [options]="methods" [control]="form.controls.method" />
                  <app-field fieldId="paidOn" label="Date du paiement" type="date" [max]="today" [control]="form.controls.paidOn" />
                  <app-field fieldId="transferReference" label="Référence du virement" [maxlength]="60" [control]="form.controls.transferReference" />
                  <app-field fieldId="accountHolder" label="Titulaire du compte" [maxlength]="80" [control]="form.controls.accountHolder" />
                  <app-field fieldId="paidAmount" label="Montant versé" inputmode="decimal" placeholder="1200,50" [control]="form.controls.paidAmount" />
                </div>
                @if (isDifferent()) {
                  <div class="callout callout--warning" role="status">
                    <p>
                      Vous indiquez {{ amount(paid()) }}, alors que le montant à payer est de {{ amount(request.payment.amount) }}. Corrigez le montant ou confirmez-le.
                    </p>
                    <label class="check" for="amountConfirmed">
                      <input #confirmation id="amountConfirmed" type="checkbox" aria-describedby="amountConfirmed-error" [checked]="isAmountConfirmed()" (change)="isAmountConfirmed.set(confirmation.checked)" />
                      <span>Je confirme avoir versé ce montant.</span>
                    </label>
                    <p class="error" id="amountConfirmed-error">{{ needsConfirmation() && !isAmountConfirmed() ? 'Confirmez ce montant ou corrigez-le ci-dessus.' : '' }}</p>
                  </div>
                }
                <app-field fieldId="comment" label="Commentaire" type="textarea" [maxlength]="4000" [control]="form.controls.comment" />
                <p class="form-status" role="alert">{{ status() }}</p>
                <button class="button button--primary" type="submit">Envoyer mon justificatif</button>
              </form>
            </section>
          }
        </div>
        <section class="panel split__side">
          <h2>Justificatifs envoyés</h2>
          @if (history().length) {
            <ul class="submission-list">
              @for (item of history(); track item.submission.at) {
                <li>
                  <p class="muted">Envoyé le {{ dateTime(item.submission.at) }}</p>
                  @if (item.row; as row) {
                    <ul class="document-list">
                      <li>
                        <app-icon name="file" />
                        <div><strong>{{ row.name }}</strong></div>
                        <app-badge [status]="row.status" />
                        <app-document-action [row]="row" />
                      </li>
                    </ul>
                  }
                  <app-summary-list [rows]="item.facts" />
                </li>
              }
            </ul>
          } @else {
            <p class="muted">Aucun justificatif envoyé pour cette demande.</p>
          }
        </section>
      </div>
    } @else if (store.requests.hasValue()) {
      <app-empty-state icon="card" title="Aucun paiement à effectuer" text="Les instructions apparaissent ici dès que notre équipe a examiné votre demande.">
        <a class="button button--outline" routerLink="/espace/demandes">Voir mes demandes</a>
      </app-empty-state>
    }
  `,
})
export class CustomerPayments {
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

  private readonly upload = viewChild(Dropzone);
  private readonly state = viewChild<ElementRef<HTMLElement>>('state');
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly api = inject(Api);
  private readonly dialogs = inject(Dialogs);
  private readonly toasts = inject(Toasts);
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
        await this.api.submitProof(request.reference, { ...values, paidOn: paidOn || null, paidAmount: this.paid() }, file);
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
