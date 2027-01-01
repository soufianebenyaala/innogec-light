import { Component, computed, input } from '@angular/core';

import { formatDate } from '../../core/format';
import { SubscriptionRequest } from '../../core/models';
import { progressOf } from '../../core/workflow';

const NOTES = { done: 'Étape franchie', current: 'Étape en cours', todo: 'À venir', stopped: 'Non atteinte' };

/** Étapes franchies et étapes à venir, clairement distinguées. */
@Component({
  selector: 'app-tracker',
  templateUrl: './tracker.component.html',
  styleUrl: './tracker.component.css',
})
export class TrackerComponent {
  readonly request = input.required<SubscriptionRequest>();
  protected readonly steps = computed(() => progressOf(this.request()));
  protected readonly notes = NOTES;
  protected readonly date = formatDate;
}
