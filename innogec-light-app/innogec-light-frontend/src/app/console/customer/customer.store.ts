import { Injectable, computed, inject } from '@angular/core';

import { NotificationService } from '../../core/services/notification.service';
import { RequestService } from '../../core/services/request.service';
import { isClosed } from '../../core/workflow';

/** Demandes et notifications du client, partagées par les pages de son espace. */
@Injectable()
export class CustomerStore {
  readonly requests = inject(RequestService).watchAll();
  readonly notifications = inject(NotificationService).watchAll();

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
