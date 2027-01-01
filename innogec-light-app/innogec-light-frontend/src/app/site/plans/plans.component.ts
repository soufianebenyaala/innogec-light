import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CONTACT_TOPICS, PLAN_PRESENTATIONS, PlanPresentation } from '../../core/catalog';
import { ConfigStore } from '../../core/config.store';
import { Plan } from '../../core/models';
import { OfferStore } from '../../core/offer.store';
import { PRICE_PENDING_NOTE, isPricePending, limitLabels, priceLabel } from '../../core/plans';

const ARCHES = 16;
/** Chaîne d'arches, comme celles du logo : sa longueur suit le nombre d'essais proposé par le plan. */
const CHAIN = `M0 24${Array.from({ length: ARCHES }, (_, index) => `a12 12 0 0 ${index % 2 ? 0 : 1} 24 0`).join('')}`;

const DEFAULT: PlanPresentation = { features: [], cta: 'Choisir ce plan', preset: { trials: 1, users: 1 } };

@Component({
  selector: 'section[appPlans]',
  imports: [RouterLink],
  templateUrl: './plans.component.html',
  styleUrl: './plans.component.css',
})
export class PlansComponent {
  protected readonly offer = inject(OfferStore);
  protected readonly chain = CHAIN;
  private readonly plans = inject(ConfigStore).plans;
  protected readonly cards = computed(() => {
    const plans = this.plans();
    const looks = plans.map(({ id }) => PLAN_PRESENTATIONS[id] ?? DEFAULT);
    const max = Math.max(...looks.map(({ preset }) => preset.trials));
    return plans.map((plan, index) => ({
      plan,
      look: looks[index],
      ratio: looks[index].preset.trials / max,
      limits: limitLabels(plans, plan),
      price: priceLabel(plan),
      note: plan.onQuote ? 'Selon votre périmètre' : isPricePending(plan) ? PRICE_PENDING_NOTE : 'Par instance',
    }));
  });

  protected choose(plan: Plan, look: PlanPresentation): void {
    this.offer.choose(plan);
    if (look.toContact) this.offer.contactTopic.set(CONTACT_TOPICS[1]);
  }
}
