import { Component, computed, inject, input } from '@angular/core';

import { ConfigStore } from '../core/config.store';
import { SectionName, describeRequest } from '../core/describe';
import { SubscriptionRequest } from '../core/models';
import { SummaryList } from '../shared/summary-list';

/** Rubriques d'une demande sous forme de cartes. */
@Component({
  selector: 'app-detail-cards',
  imports: [SummaryList],
  host: { class: 'cards', style: 'display: block' },
  template: `
    @for (section of sections(); track section.title) {
      <section class="panel">
        <h2>{{ section.title }}</h2>
        <app-summary-list [rows]="section.rows" />
      </section>
    }
  `,
})
export class DetailCards {
  readonly request = input.required<SubscriptionRequest>();
  readonly names = input.required<SectionName[]>();
  private readonly plans = inject(ConfigStore).plans;
  protected readonly sections = computed(() => describeRequest(this.request(), this.plans(), this.names()));
}
