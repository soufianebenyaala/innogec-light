import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AdminService } from '../../../core/services/admin.service';
import { formatDateTime, plural } from '../../../core/format';
import { IconName } from '../../../core/icons';
import { AdminAction, RequestStatus } from '../../../core/models';
import { ADMIN_ACTIONS, REQUEST_STATUSES } from '../../../core/workflow';
import { BadgeComponent } from '../../../shared/badge/badge.component';
import { IconComponent } from '../../../shared/icon/icon.component';
import { LoadStateComponent } from '../../../shared/load-state/load-state.component';
import { CountDirective } from '../../../shared/count.directive';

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
  imports: [BadgeComponent, CountDirective, IconComponent, LoadStateComponent, RouterLink],
  host: { class: 'page' },
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class AdminDashboardComponent {
  private readonly adminService = inject(AdminService);
  protected readonly requests = this.adminService.watchRequests();
  protected readonly activity = this.adminService.watchActivity();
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
