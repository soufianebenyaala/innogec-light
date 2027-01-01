import { Component, computed, input } from '@angular/core';

import { formatDateTime } from '../../core/format';
import { Role, SubscriptionRequest } from '../../core/models';
import { conversationOf } from '../../core/workflow';

@Component({
  selector: 'app-conversation',
  templateUrl: './conversation.component.html',
  styleUrl: './conversation.component.css',
})
export class ConversationComponent {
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
