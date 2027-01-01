import { Component, inject } from '@angular/core';

import { Api, liveResource } from '../../core/api';
import { errorMessage } from '../../core/auth';
import { formatDateTime } from '../../core/format';
import { ContactMessage } from '../../core/models';
import { EmptyState } from '../../shared/empty-state';
import { Icon } from '../../shared/icon';
import { LoadState } from '../../shared/load-state';
import { Toasts } from '../../shared/toasts';

/** Messages envoyés par le formulaire de contact du site. */
@Component({
  selector: 'app-admin-messages',
  imports: [EmptyState, Icon, LoadState],
  host: { class: 'page' },
  template: `
    <div class="page-head">
      <div>
        <h1>Messages</h1>
        <p class="page-head__lead">Les questions envoyées depuis le formulaire de contact du site.</p>
      </div>
    </div>
    <app-load-state [resource]="messages" />
    @if (messages.hasValue()) {
      <ul class="notifications">
        @for (message of messages.value(); track message.id) {
          <li class="notification" [class.is-unread]="!message.handled">
            <app-icon name="message" />
            <div class="notification__body">
              <h2>
                {{ message.topic }}
                @if (!message.handled) {
                  <span class="tag">À traiter</span>
                }
              </h2>
              <p>{{ message.name }}{{ message.organization ? ', ' + message.organization : '' }}</p>
              <p class="message__text">{{ message.message }}</p>
              <p class="muted">{{ dateTime(message.at) }}</p>
              <div class="actions">
                <a class="text-link" [href]="'mailto:' + message.email">Répondre à {{ message.email }}</a>
                @if (!message.handled) {
                  <button class="link-button" type="button" [attr.aria-label]="'Marquer comme traité : message de ' + message.name" (click)="markHandled(message.id)">Marquer comme traité</button>
                }
              </div>
            </div>
          </li>
        }
      </ul>
      @if (!messages.value().length) {
        <app-empty-state icon="message" title="Aucun message" text="Les messages du formulaire de contact apparaîtront ici." />
      }
    }
  `,
})
export class AdminMessages {
  protected readonly messages = liveResource<ContactMessage[]>(() => '/api/admin/messages');
  protected readonly dateTime = formatDateTime;
  private readonly api = inject(Api);
  private readonly toasts = inject(Toasts);

  protected async markHandled(id: number): Promise<void> {
    try {
      await this.api.markHandled(id);
      this.messages.reload();
    } catch (error) {
      this.toasts.show(errorMessage(error), 'danger');
    }
  }
}
