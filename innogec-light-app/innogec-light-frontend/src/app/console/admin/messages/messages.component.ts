import { Component, inject } from '@angular/core';

import { ContactService } from '../../../core/services/contact.service';
import { errorMessage } from '../../../core/error-message';
import { formatDateTime } from '../../../core/format';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/icon/icon.component';
import { LoadStateComponent } from '../../../shared/load-state/load-state.component';
import { ToastService } from '../../../shared/toast.service';

/** Messages envoyés par le formulaire de contact du site. */
@Component({
  selector: 'app-admin-messages',
  imports: [EmptyStateComponent, IconComponent, LoadStateComponent],
  host: { class: 'page' },
  templateUrl: './messages.component.html',
  styleUrl: './messages.component.css',
})
export class AdminMessagesComponent {
  private readonly contactService = inject(ContactService);
  protected readonly messages = this.contactService.watchMessages();
  protected readonly dateTime = formatDateTime;
  private readonly toasts = inject(ToastService);

  protected async markHandled(id: number): Promise<void> {
    try {
      await this.contactService.markHandled(id);
      this.messages.reload();
    } catch (error) {
      this.toasts.show(errorMessage(error), 'danger');
    }
  }
}
