import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ConfigStore } from '../../core/config.store';
import { formatDate } from '../../core/format';
import { IconName } from '../../core/icons';
import { SubscriptionRequest } from '../../core/models';
import { planName } from '../../core/plans';
import { SessionStore } from '../../core/session.store';
import { describeStatus, isClosed, progressOf } from '../../core/workflow';
import { Badge } from '../../shared/badge';
import { EmptyState } from '../../shared/empty-state';
import { Gauge } from '../../shared/gauge';
import { Icon } from '../../shared/icon';
import { LoadState } from '../../shared/load-state';
import { Count } from '../../shared/motion';
import { Row, SummaryList } from '../../shared/summary-list';
import { documentsOf } from '../documents';
import { Tracker } from '../tracker';
import { CustomerStore } from './customer-area';

interface NextAction {
  label: string;
  path: string;
  queryParams?: Record<string, string>;
  fragment?: string;
}

@Component({
  selector: 'app-customer-dashboard',
  imports: [Badge, Count, EmptyState, Gauge, Icon, LoadState, RouterLink, SummaryList, Tracker],
  host: { class: 'page' },
  template: `
    <div class="page-head">
      <div>
        <h1>Bonjour {{ profile()?.fullName }}</h1>
        <p class="page-head__lead">{{ profile()?.organization }}</p>
      </div>
      <a class="button button--outline" routerLink="/" fragment="simulateur">Nouvelle demande</a>
    </div>
    <app-load-state [resource]="store.requests" />
    @if (store.requests.hasValue()) {
      <ul class="stats">
        @for (card of cards(); track card.label) {
          <li>
            <a class="stat" [routerLink]="card.path">
              <app-icon [name]="card.icon" />
              <span class="stat__value" [appCount]="card.value"></span>
              <span class="stat__label">{{ card.label }}</span>
            </a>
          </li>
        }
      </ul>
      <div class="dashboard">
        <section class="panel current" [class.has-gauge]="current()" aria-label="Demande en cours">
          @if (current(); as request) {
            <div class="current__head">
              <h2>Demande {{ request.reference }}</h2>
              <app-badge [status]="describe(request)" />
              <app-gauge [ratio]="progress().ratio" [value]="progress().value" label="étapes franchies" />
            </div>
            <p class="current__text">{{ describe(request).text }}</p>
            <app-summary-list look="facts" [rows]="factsOf(request)" />
            <app-tracker [request]="request" />
            <a class="text-link" [routerLink]="['/espace/demandes', request.reference]">Voir le détail</a>
          } @else {
            <app-empty-state icon="requests" title="Aucune demande" text="Configurez votre abonnement pour commencer.">
              <a class="button button--outline" routerLink="/" fragment="tarifs">Choisir un plan</a>
            </app-empty-state>
          }
        </section>
        <section class="panel next">
          <h2>Prochaines étapes</h2>
          <ul class="next__list">
            @for (request of store.open(); track request.reference) {
              @let action = actionOf(request);
              <li class="step" [class.step--todo]="action">
                <app-icon [name]="action ? 'alert' : 'clock'" />
                <div>
                  <strong>{{ action ? 'À faire de votre côté' : 'Côté équipe Innogec Light' }}</strong>
                  <p>{{ describe(request).next }}</p>
                  <span class="muted">{{ request.reference }}</span>
                  @if (action) {
                    <a class="button button--primary" [routerLink]="action.path" [queryParams]="action.queryParams" [fragment]="action.fragment">{{ action.label }}</a>
                  }
                </div>
              </li>
            } @empty {
              <li class="step">
                <app-icon name="check" />
                <div>
                  <strong>Rien à faire pour le moment</strong>
                  <p>Vous n’avez aucune demande en cours.</p>
                </div>
              </li>
            }
          </ul>
        </section>
      </div>
    }
  `,
})
export class CustomerDashboard {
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
