import { Component, computed, input } from '@angular/core';

import { formatDateTime } from '../core/format';
import { Role, SubscriptionRequest } from '../core/models';
import { conversationOf } from '../core/workflow';

@Component({
  selector: 'app-conversation',
  template: `
    @if (messages().length) {
      <ol class="conversation">
        @for (message of messages(); track $index) {
          <li class="message" [class.message--mine]="message.by === viewer()">
            <p class="message__meta">
              <strong>{{ authorOf(message.by) }}</strong>
              <span>{{ dateTime(message.at) }}</span>
            </p>
            @if (message.context) {
              <p class="message__context">{{ message.context }}</p>
            }
            <p class="message__text">{{ message.text }}</p>
          </li>
        }
      </ol>
    } @else {
      <p class="muted">Aucun message pour le moment.</p>
    }
  `,
})
export class Conversation {
  readonly request = input.required<SubscriptionRequest>();
  /** Rôle de la personne qui lit, pour distinguer ses propres messages. */
  readonly viewer = input.required<Role>();
  protected readonly messages = computed(() => conversationOf(this.request()));
  protected readonly dateTime = formatDateTime;

  protected authorOf(role: Role): string {
    if (role === this.viewer()) return 'Vous';
    return role === 'ADMIN' ? 'Équipe Innogec Light' : this.request().form.fullName;
  }
}
