import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { NotificationService } from '../../../core/services/notification.service';
import { errorMessage } from '../../../core/error-message';
import { formatDateTime } from '../../../core/format';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/icon/icon.component';
import { LoadStateComponent } from '../../../shared/load-state/load-state.component';
import { ToastService } from '../../../shared/toast.service';
import { CustomerStore } from '../customer.store';

@Component({
  selector: 'app-customer-notifications',
  imports: [EmptyStateComponent, IconComponent, LoadStateComponent, RouterLink],
  host: { class: 'page' },
  templateUrl: './notifications.component.html',
  styleUrl: './notifications.component.css',
})
export class CustomerNotificationsComponent {
  protected readonly store = inject(CustomerStore);
  protected readonly dateTime = formatDateTime;
  private readonly notificationService = inject(NotificationService);
  private readonly toasts = inject(ToastService);

  /** id absent : toutes les notifications. */
  protected async markRead(id?: number): Promise<void> {
    try {
      await this.notificationService.markRead(id);
      this.store.notifications.reload();
      if (id === undefined) this.toasts.show('Toutes les notifications sont lues.');
    } catch (error) {
      this.toasts.show(errorMessage(error), 'danger');
    }
  }
}
