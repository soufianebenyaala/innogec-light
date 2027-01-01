import { Component, OnInit, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AdminService } from '../../../core/services/admin.service';
import { ConfigStore } from '../../../core/config.store';
import { formatDate, plural, toIsoDay } from '../../../core/format';
import { RequestSummary } from '../../../core/models';
import { planName } from '../../../core/plans';
import { PAYMENT_STATUSES, REQUEST_STATUSES, StatusLook } from '../../../core/workflow';
import { BadgeComponent } from '../../../shared/badge/badge.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { FieldComponent, Option } from '../../../shared/field/field.component';
import { LoadStateComponent } from '../../../shared/load-state/load-state.component';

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
  imports: [BadgeComponent, EmptyStateComponent, FieldComponent, LoadStateComponent, ReactiveFormsModule, RouterLink],
  host: { class: 'page' },
  templateUrl: './requests.component.html',
  styleUrl: './requests.component.css',
})
export class AdminRequestsComponent implements OnInit {
  /** Filtre demandé par le tableau de bord, lu dans l'adresse. */
  readonly statut = input<string>();

  protected readonly resource = inject(AdminService).watchRequests();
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
