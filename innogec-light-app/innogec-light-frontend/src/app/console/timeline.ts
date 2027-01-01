import { Component, computed, input } from '@angular/core';

import { formatDateTime } from '../core/format';
import { SubscriptionRequest } from '../core/models';
import { REQUEST_STATUSES } from '../core/workflow';

/** Historique : uniquement ce qui a réellement eu lieu, du plus récent au plus ancien. */
@Component({
  selector: 'app-timeline',
  template: `
    <ol class="timeline">
      @for (event of events(); track $index) {
        <li class="timeline__item tone-{{ statuses[event.status].tone }}">
          <strong>{{ event.label }}</strong>
          <span>{{ dateTime(event.at) }}, {{ event.by === 'ADMIN' ? 'Équipe Innogec Light' : 'Client' }}</span>
        </li>
      }
    </ol>
  `,
})
export class Timeline {
  readonly request = input.required<SubscriptionRequest>();
  protected readonly events = computed(() => [...this.request().timeline].reverse());
  protected readonly statuses = REQUEST_STATUSES;
  protected readonly dateTime = formatDateTime;
}
