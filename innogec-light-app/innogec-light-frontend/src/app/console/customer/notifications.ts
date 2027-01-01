import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Api } from '../../core/api';
import { errorMessage } from '../../core/auth';
import { formatDateTime } from '../../core/format';
import { EmptyState } from '../../shared/empty-state';
import { Icon } from '../../shared/icon';
import { LoadState } from '../../shared/load-state';
import { Toasts } from '../../shared/toasts';
import { CustomerStore } from './customer-area';

@Component({
  selector: 'app-customer-notifications',
  imports: [EmptyState, Icon, LoadState, RouterLink],
  host: { class: 'page' },
  template: `
    <div class="page-head">
      <div>
        <h1>Notifications</h1>
        <p class="page-head__lead">Chaque message correspond à une étape réelle de vos demandes.</p>
      </div>
      @if (store.unread()) {
        <button class="button button--outline" type="button" (click)="markRead()">Tout marquer comme lu</button>
      }
    </div>
    <app-load-state [resource]="store.notifications" />
    @if (store.notifications.hasValue()) {
      <ul class="notifications">
        @for (notification of store.notifications.value(); track notification.id) {
          <li class="notification" [class.is-unread]="!notification.read">
            <app-icon name="bell" />
            <div class="notification__body">
              <h2>
                {{ notification.title }}
                @if (!notification.read) {
                  <span class="tag">Non lue</span>
                }
              </h2>
              <p>{{ notification.message }}</p>
              <p class="muted">{{ dateTime(notification.at) }}</p>
              <div class="actions">
                <a class="text-link" [routerLink]="['/espace/demandes', notification.reference]" (click)="!notification.read && markRead(notification.id)">Voir la demande {{ notification.reference }}</a>
                @if (!notification.read) {
                  <button class="link-button" type="button" [attr.aria-label]="'Marquer comme lue : ' + notification.title" (click)="markRead(notification.id)">Marquer comme lue</button>
                }
              </div>
            </div>
          </li>
        }
      </ul>
      @if (!store.notifications.value().length) {
        <app-empty-state icon="bell" title="Aucune notification" text="Vous serez prévenu ici à chaque étape de votre demande." />
      }
    }
  `,
})
export class CustomerNotifications {
  protected readonly store = inject(CustomerStore);
  protected readonly dateTime = formatDateTime;
  private readonly api = inject(Api);
  private readonly toasts = inject(Toasts);

  /** id absent : toutes les notifications. */
  protected async markRead(id?: number): Promise<void> {
    try {
      await this.api.markRead(id);
      this.store.notifications.reload();
      if (id === undefined) this.toasts.show('Toutes les notifications sont lues.');
    } catch (error) {
      this.toasts.show(errorMessage(error), 'danger');
    }
  }
}
