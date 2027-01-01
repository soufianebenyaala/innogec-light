import { Component, computed, input } from '@angular/core';

import { formatDate } from '../core/format';
import { SubscriptionRequest } from '../core/models';
import { progressOf } from '../core/workflow';

const NOTES = { done: 'Étape franchie', current: 'Étape en cours', todo: 'À venir', stopped: 'Non atteinte' };

/** Étapes franchies et étapes à venir, clairement distinguées. */
@Component({
  selector: 'app-tracker',
  template: `
    <ol class="tracker" aria-label="Avancement de la demande">
      @for (step of steps(); track step.label) {
        <li class="tracker__step is-{{ step.state }}" [attr.aria-current]="step.state === 'current' ? 'step' : null">
          <span class="tracker__mark" aria-hidden="true"></span>
          <strong>{{ step.label }}</strong>
          <small>{{ step.at ? date(step.at) : notes[step.state] }}</small>
          @if (step.at) {
            <span class="visually-hidden">{{ notes[step.state] }}</span>
          }
        </li>
      }
    </ol>
  `,
})
export class Tracker {
  readonly request = input.required<SubscriptionRequest>();
  protected readonly steps = computed(() => progressOf(this.request()));
  protected readonly notes = NOTES;
  protected readonly date = formatDate;
}
