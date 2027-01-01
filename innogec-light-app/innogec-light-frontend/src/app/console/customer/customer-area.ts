import { Component, Injectable, computed, inject } from '@angular/core';

import { liveResource } from '../../core/api';
import { AppNotification, SubscriptionRequest } from '../../core/models';
import { isClosed } from '../../core/workflow';
import { MenuItem, Shell } from '../shell';

/** Demandes et notifications du client, partagées par les pages de son espace. */
@Injectable()
export class CustomerStore {
  readonly requests = liveResource<SubscriptionRequest[]>(() => '/api/requests');
  readonly notifications = liveResource<AppNotification[]>(() => '/api/notifications');

  readonly list = computed(() => (this.requests.hasValue() ? this.requests.value() : []));
  readonly open = computed(() => this.list().filter((request) => !isClosed(request)));
  /** Demandes pour lesquelles un paiement a été demandé. */
  readonly orders = computed(() => this.list().filter(({ payment }) => payment.requestedAt));
  readonly unread = computed(() => (this.notifications.hasValue() ? this.notifications.value().filter(({ read }) => !read).length : 0));

  reload(): void {
    this.requests.reload();
    this.notifications.reload();
  }
}

const MENU: MenuItem[] = [
  { label: 'Tableau de bord', icon: 'home', path: '/espace' },
  { label: 'Mes demandes', icon: 'requests', path: '/espace/demandes' },
  { label: 'Commandes', icon: 'orders', path: '/espace/commandes' },
  { label: 'Paiements', icon: 'card', path: '/espace/paiements' },
  { label: 'Documents', icon: 'file', path: '/espace/documents' },
  { label: 'Notifications', icon: 'bell', path: '/espace/notifications', hasCount: true },
  { label: 'Profil', icon: 'user', path: '/espace/profil' },
];

@Component({
  selector: 'app-customer-area',
  imports: [Shell],
  providers: [CustomerStore],
  template: `<app-shell space="Espace client" [menu]="menu" [unread]="store.unread()" />`,
})
export class CustomerArea {
  protected readonly store = inject(CustomerStore);
  protected readonly menu = MENU;
}
