import { Component, computed, inject, input } from '@angular/core';

import { ConfigStore } from '../../core/config.store';
import { SectionName, describeRequest } from '../../core/describe';
import { SubscriptionRequest } from '../../core/models';
import { SummaryListComponent } from '../../shared/summary-list/summary-list.component';

/** Rubriques d'une demande sous forme de cartes. */
@Component({
  selector: 'app-detail-cards',
  imports: [SummaryListComponent],
  host: { class: 'cards', style: 'display: block' },
  templateUrl: './detail-cards.component.html',
  styleUrl: './detail-cards.component.css',
})
export class DetailCardsComponent {
  readonly request = input.required<SubscriptionRequest>();
  readonly names = input.required<SectionName[]>();
  private readonly plans = inject(ConfigStore).plans;
  protected readonly sections = computed(() => describeRequest(this.request(), this.plans(), this.names()));
}
