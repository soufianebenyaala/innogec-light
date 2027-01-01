import { Component, computed } from '@angular/core';
import { RouterLink } from '@angular/router';

import { liveResource } from '../../core/api';
import { formatDateTime, plural } from '../../core/format';
import { IconName } from '../../core/icons';
import { Activity, AdminAction, RequestStatus, RequestSummary } from '../../core/models';
import { ADMIN_ACTIONS, REQUEST_STATUSES } from '../../core/workflow';
import { Badge } from '../../shared/badge';
import { Icon } from '../../shared/icon';
import { LoadState } from '../../shared/load-state';
import { Count } from '../../shared/motion';

interface Counter {
  label: string;
  icon: IconName;
  /** Filtre ouvert dans la liste. Absent : toutes les demandes. */
  statuses?: RequestStatus[];
  /** Demande une action de l'équipe. */
  isWork?: boolean;
}

const COUNTERS: Counter[] = [
  { label: 'Demandes au total', icon: 'requests' },
  { label: 'À examiner', icon: 'send', statuses: ['SUBMITTED'], isWork: true },
  { label: 'En attente de paiement', icon: 'card', statuses: ['AWAITING_PAYMENT'] },
  { label: 'Justificatifs à vérifier', icon: 'file', statuses: ['PROOF_SUBMITTED', 'PAYMENT_UNDER_VERIFICATION'], isWork: true },
  { label: 'Informations demandées', icon: 'message', statuses: ['INFO_REQUESTED'] },
  { label: 'Approuvées ou terminées', icon: 'shield', statuses: ['APPROVED', 'COMPLETED'] },
  { label: 'Refusées', icon: 'close', statuses: ['REJECTED'] },
];

/** Action attendue de l'équipe à chaque étape. Les autres statuts dépendent du client ou sont terminés. */
const NEXT_ACTIONS: Partial<Record<RequestStatus, AdminAction>> = {
  SUBMITTED: 'REQUEST_PAYMENT',
  PROOF_SUBMITTED: 'CONFIRM_PROOF',
  PAYMENT_UNDER_VERIFICATION: 'APPROVE_PAYMENT',
  PAYMENT_APPROVED: 'APPROVE_REQUEST',
  APPROVED: 'COMPLETE',
};

@Component({
  selector: 'app-admin-dashboard',
  imports: [Badge, Count, Icon, LoadState, RouterLink],
  host: { class: 'page' },
  template: `
    <div class="page-head">
      <div>
        <h1>Administration</h1>
        <p class="page-head__lead">Les demandes d’abonnement et leur avancement.</p>
      </div>
      <a class="button button--outline" routerLink="/administration/demandes">Voir toutes les demandes</a>
    </div>
    <app-load-state [resource]="requests" />
    @if (requests.hasValue()) {
      <ul class="stats stats--admin">
        @for (counter of counters(); track counter.label) {
          <li>
            <a class="stat" [class.stat--work]="counter.isWork && counter.count" routerLink="/administration/demandes" [queryParams]="filterOf(counter.statuses)">
              <app-icon [name]="counter.icon" />
              <span class="stat__value" [appCount]="counter.count"></span>
              <span class="stat__label">{{ counter.label }}</span>
            </a>
          </li>
        }
      </ul>
      <div class="dashboard">
        <section class="panel">
          <h2>À traiter</h2>
          <ul class="queue">
            @for (item of queue(); track item.request.reference) {
              <li>
                <div>
                  <a class="text-link" [routerLink]="['/administration/demandes', item.request.reference]">{{ item.request.reference }}, {{ item.request.organization }}</a>
                  <span class="muted">Prochaine action : {{ item.action }}</span>
                </div>
                <app-badge [status]="statuses[item.request.status]" />
              </li>
            } @empty {
              <li class="muted">Aucune demande n’attend votre intervention.</li>
            }
          </ul>
        </section>
        <section class="panel">
          <h2>Demandes par statut</h2>
          <ul class="breakdown">
            @for (row of breakdown(); track row.status) {
              <li>
                <a routerLink="/administration/demandes" [queryParams]="{ statut: row.status }" [title]="row.label + ' : ' + plural(row.count, 'demande')">
                  <span class="breakdown__label">{{ row.label }}</span>
                  <span class="bar"><span class="bar__fill" [style.width.%]="row.width"></span></span>
                  <strong>{{ row.count }}</strong>
                </a>
              </li>
            }
          </ul>
        </section>
        <section class="panel dashboard__wide">
          <h2>Activité récente</h2>
          <app-load-state [resource]="activity" />
          @if (activity.hasValue()) {
            <ol class="timeline timeline--columns">
              @for (item of activity.value(); track $index) {
                <li class="timeline__item tone-{{ statuses[item.event.status].tone }}">
                  <strong>{{ item.event.label }}</strong>
                  <a class="text-link" [routerLink]="['/administration/demandes', item.reference]">{{ item.reference }}, {{ item.organization }}</a>
                  <span>{{ dateTime(item.event.at) }}, {{ item.event.by === 'ADMIN' ? 'équipe' : 'client' }}</span>
                </li>
              }
            </ol>
          }
        </section>
      </div>
    }
  `,
})
export class AdminDashboard {
  protected readonly requests = liveResource<RequestSummary[]>(() => '/api/admin/requests');
  protected readonly activity = liveResource<Activity[]>(() => '/api/admin/activity');
  protected readonly statuses = REQUEST_STATUSES;
  protected readonly dateTime = formatDateTime;
  protected readonly plural = plural;
  private readonly list = computed(() => (this.requests.hasValue() ? this.requests.value() : []));

  protected readonly counters = computed(() => COUNTERS.map((counter) => ({ ...counter, count: this.countOf(counter.statuses) })));
  protected readonly queue = computed(() =>
    this.list().flatMap((request) => {
      const action = NEXT_ACTIONS[request.status];
      return action ? [{ request, action: ADMIN_ACTIONS[action].label.toLowerCase() }] : [];
    }),
  );
  protected readonly breakdown = computed(() => {
    const rows = (Object.keys(REQUEST_STATUSES) as RequestStatus[])
      .filter((status) => status !== 'DRAFT')
      .map((status) => ({ status, label: REQUEST_STATUSES[status].label, count: this.countOf([status]) }));
    const max = Math.max(1, ...rows.map(({ count }) => count));
    return rows.map((row) => ({ ...row, width: (row.count / max) * 100 }));
  });

  protected filterOf = (statuses?: RequestStatus[]) => (statuses ? { statut: statuses.join('.') } : {});

  private countOf(statuses?: RequestStatus[]): number {
    return this.list().filter(({ status }) => !statuses || statuses.includes(status)).length;
  }
}
