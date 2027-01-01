import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ConfigStore } from '../../../core/config.store';
import { formatDate } from '../../../core/format';
import { IconName } from '../../../core/icons';
import { SubscriptionRequest } from '../../../core/models';
import { planName } from '../../../core/plans';
import { SessionStore } from '../../../core/session.store';
import { describeStatus, isClosed, progressOf } from '../../../core/workflow';
import { BadgeComponent } from '../../../shared/badge/badge.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { GaugeComponent } from '../../../shared/gauge/gauge.component';
import { IconComponent } from '../../../shared/icon/icon.component';
import { LoadStateComponent } from '../../../shared/load-state/load-state.component';
import { CountDirective } from '../../../shared/count.directive';
import { Row, SummaryListComponent } from '../../../shared/summary-list/summary-list.component';
import { documentsOf } from '../../document-row';
import { TrackerComponent } from '../../tracker/tracker.component';
import { CustomerStore } from '../customer.store';

interface NextAction {
  label: string;
  path: string;
  queryParams?: Record<string, string>;
  fragment?: string;
}

@Component({
  selector: 'app-customer-dashboard',
  imports: [BadgeComponent, CountDirective, EmptyStateComponent, GaugeComponent, IconComponent, LoadStateComponent, RouterLink, SummaryListComponent, TrackerComponent],
  host: { class: 'page' },
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class CustomerDashboardComponent {
  protected readonly store = inject(CustomerStore);
  private readonly session = inject(SessionStore);
  private readonly plans = inject(ConfigStore).plans;

  protected readonly describe = describeStatus;
  protected readonly profile = computed(() => this.session.account()?.profile);
  /** Demande mise en avant : la dernière qui avance encore, sinon la plus récente. */
  protected readonly current = computed(() => this.store.list().find((request) => !isClosed(request)) ?? this.store.list().at(0));
  protected readonly progress = computed(() => {
    const request = this.current();
    const steps = request ? progressOf(request) : [];
    const done = steps.filter(({ state }) => state === 'done').length;
    return { ratio: steps.length ? done / steps.length : 0, value: `${done}/${steps.length}` };
  });
  protected readonly cards = computed((): { icon: IconName; label: string; value: number; path: string }[] => [
    { icon: 'requests', label: 'Demandes en cours', value: this.store.open().length, path: '/espace/demandes' },
    { icon: 'orders', label: 'Commandes', value: this.store.orders().length, path: '/espace/commandes' },
    { icon: 'card', label: 'Paiements à effectuer', value: this.store.list().filter(({ status }) => status === 'AWAITING_PAYMENT').length, path: '/espace/paiements' },
    { icon: 'file', label: 'Documents', value: this.store.list().flatMap(documentsOf).length, path: '/espace/documents' },
    { icon: 'bell', label: 'Notifications non lues', value: this.store.unread(), path: '/espace/notifications' },
  ]);

  protected factsOf(request: SubscriptionRequest): Row[] {
    return [
      ['Plan', planName(this.plans(), request.planId)],
      ['Essais', String(request.trials)],
      ['Utilisateurs', String(request.users)],
      ['Mise à jour', formatDate(request.updatedAt)],
    ];
  }

  protected actionOf({ status, reference, awaitingEmail }: SubscriptionRequest): NextAction | null {
    if (awaitingEmail) return { label: 'Voir la demande', path: `/espace/demandes/${reference}` };
    if (status === 'DRAFT') return { label: 'Compléter le brouillon', path: '/', queryParams: { brouillon: reference }, fragment: 'demande' };
    if (status === 'AWAITING_PAYMENT') return { label: 'Voir les instructions de paiement', path: '/espace/paiements', queryParams: { ref: reference } };
    if (status === 'INFO_REQUESTED') return { label: 'Répondre à la demande', path: `/espace/demandes/${reference}`, fragment: 'echanges' };
    return null;
  }
}
