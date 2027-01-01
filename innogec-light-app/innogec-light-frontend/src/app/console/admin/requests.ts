import { Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { liveResource } from '../../core/api';
import { ConfigStore } from '../../core/config.store';
import { formatDate, plural, toIsoDay } from '../../core/format';
import { RequestSummary } from '../../core/models';
import { planName } from '../../core/plans';
import { PAYMENT_STATUSES, REQUEST_STATUSES, StatusLook } from '../../core/workflow';
import { Badge } from '../../shared/badge';
import { EmptyState } from '../../shared/empty-state';
import { Field, Option } from '../../shared/field';
import { LoadState } from '../../shared/load-state';

const NO_FILTER = { search: '', status: '', payment: '', plan: '', organization: '', from: '', to: '' };

const optionsOf = (looks: Record<string, StatusLook>): Option[] =>
  Object.entries(looks)
    .filter(([id]) => id !== 'DRAFT')
    .map(([value, { label }]) => ({ value, label }));

const ALL = { value: '', label: 'Tous' };
const STATUS_OPTIONS: Option[] = [
  ALL,
  ...optionsOf(REQUEST_STATUSES),
  // Regroupements ouverts depuis le tableau de bord.
  { value: 'PROOF_SUBMITTED.PAYMENT_UNDER_VERIFICATION', label: 'Justificatifs à vérifier' },
  { value: 'APPROVED.COMPLETED', label: 'Approuvées ou terminées' },
];

const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function matches(request: RequestSummary, filters: typeof NO_FILTER): boolean {
  const search = normalize(filters.search.trim());
  const day = toIsoDay(new Date(request.createdAt));
  return (
    (!search || [request.reference, request.organization, request.email].some((text) => normalize(text).includes(search))) &&
    (!filters.status || filters.status.split('.').includes(request.status)) &&
    (!filters.payment || request.paymentStatus === filters.payment) &&
    (!filters.plan || request.planId === filters.plan) &&
    (!filters.organization || request.organization === filters.organization) &&
    (!filters.from || day >= filters.from) &&
    (!filters.to || day <= filters.to)
  );
}

/** Liste des demandes : recherche et filtres. */
@Component({
  selector: 'app-admin-requests',
  imports: [Badge, EmptyState, Field, LoadState, ReactiveFormsModule, RouterLink],
  host: { class: 'page' },
  template: `
    <div class="page-head">
      <div>
        <h1>Demandes</h1>
        <p class="page-head__lead" role="status">{{ count() }}</p>
      </div>
    </div>
    <form class="panel filters" role="search" [formGroup]="form">
      <app-field class="filters__search" fieldId="search" label="Référence, organisation ou e-mail" type="search" [control]="form.controls.search" />
      <app-field fieldId="status" label="Statut" type="select" [options]="statusOptions" [control]="form.controls.status" />
      <app-field fieldId="payment" label="Paiement" type="select" [options]="paymentOptions" [control]="form.controls.payment" />
      <app-field fieldId="plan" label="Plan" type="select" [options]="planOptions()" [control]="form.controls.plan" />
      <app-field fieldId="organization" label="Organisation" type="select" [options]="organizationOptions()" [control]="form.controls.organization" />
      <app-field fieldId="from" label="Du" type="date" [control]="form.controls.from" />
      <app-field fieldId="to" label="Au" type="date" [control]="form.controls.to" />
      <button class="link-button" type="button" (click)="form.reset()">Effacer les filtres</button>
    </form>
    <app-load-state [resource]="resource" />
    @if (results().length) {
      <div class="table-wrap">
        <table class="table">
          <caption class="visually-hidden">Demandes des clients</caption>
          <thead>
            <tr>
              <th scope="col">Référence</th>
              <th scope="col">Organisation</th>
              <th scope="col">Contact</th>
              <th scope="col">Plan</th>
              <th scope="col">Date</th>
              <th scope="col">Paiement</th>
              <th scope="col">Statut</th>
              <th scope="col">Mise à jour</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            @for (request of results(); track request.reference) {
              <tr>
                <td data-label="Référence"><a class="text-link" [routerLink]="request.reference">{{ request.reference }}</a></td>
                <td data-label="Organisation">{{ request.organization }}</td>
                <td data-label="Contact"><span class="stack"><span>{{ request.fullName }}</span><small>{{ request.email }}</small></span></td>
                <td data-label="Plan">{{ planName(plans(), request.planId) }}</td>
                <td data-label="Date">{{ date(request.createdAt) }}</td>
                <td data-label="Paiement"><app-badge [status]="paymentStatuses[request.paymentStatus]" /></td>
                <td data-label="Statut"><app-badge [status]="statuses[request.status]" /></td>
                <td data-label="Mise à jour">{{ date(request.updatedAt) }}</td>
                <td data-label="Action"><a class="text-link" [routerLink]="request.reference" [attr.aria-label]="'Ouvrir ' + request.reference">Ouvrir</a></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    } @else if (resource.hasValue()) {
      <app-empty-state icon="search" title="Aucune demande trouvée" text="Modifiez votre recherche ou effacez les filtres." />
    }
  `,
})
export class AdminRequests {
  /** Filtre demandé par le tableau de bord, lu dans l'adresse. */
  readonly statut = input<string>();

  protected readonly resource = liveResource<RequestSummary[]>(() => '/api/admin/requests');
  protected readonly plans = inject(ConfigStore).plans;
  protected readonly planName = planName;
  protected readonly statuses = REQUEST_STATUSES;
  protected readonly paymentStatuses = PAYMENT_STATUSES;
  protected readonly date = formatDate;
  protected readonly statusOptions = STATUS_OPTIONS;
  protected readonly paymentOptions: Option[] = [ALL, ...optionsOf(PAYMENT_STATUSES)];
  protected readonly planOptions = computed((): Option[] => [ALL, ...this.plans().map(({ id, name }) => ({ value: id, label: name }))]);
  protected readonly form = inject(NonNullableFormBuilder).group(NO_FILTER);

  private readonly list = computed(() => (this.resource.hasValue() ? this.resource.value() : []));
  private readonly filters = toSignal(this.form.valueChanges, { initialValue: NO_FILTER });
  protected readonly organizationOptions = computed((): Option[] => {
    const names = [...new Set(this.list().map(({ organization }) => organization))].sort((a, b) => a.localeCompare(b, 'fr'));
    return [{ value: '', label: 'Toutes' }, ...names];
  });
  protected readonly results = computed(() => this.list().filter((request) => matches(request, { ...NO_FILTER, ...this.filters() })));
  protected readonly count = computed(() => (this.resource.hasValue() ? `${plural(this.results().length, 'demande')} sur ${this.list().length}` : ''));

  ngOnInit(): void {
    const preset = this.statut();
    if (STATUS_OPTIONS.some((option) => typeof option !== 'string' && option.value === preset)) this.form.controls.status.setValue(preset ?? '');
  }
}
