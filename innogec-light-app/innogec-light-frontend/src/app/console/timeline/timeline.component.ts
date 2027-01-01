import { Component, computed, input } from '@angular/core';

import { formatDateTime } from '../../core/format';
import { SubscriptionRequest } from '../../core/models';
import { REQUEST_STATUSES } from '../../core/workflow';

/** Historique : uniquement ce qui a réellement eu lieu, du plus récent au plus ancien. */
@Component({
  selector: 'app-timeline',
  templateUrl: './timeline.component.html',
  styleUrl: './timeline.component.css',
})
export class TimelineComponent {
  readonly request = input.required<SubscriptionRequest>();
  protected readonly events = computed(() => [...this.request().timeline].reverse());
  protected readonly statuses = REQUEST_STATUSES;
  protected readonly dateTime = formatDateTime;
}
