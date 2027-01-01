import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CONTACT_TOPICS, PLAN_PRESENTATIONS, PlanPresentation } from '../core/catalog';
import { ConfigStore } from '../core/config.store';
import { Plan } from '../core/models';
import { OfferStore } from '../core/offer.store';
import { PRICE_PENDING_NOTE, isPricePending, limitLabels, priceLabel } from '../core/plans';

const ARCHES = 16;
/** Chaîne d'arches, comme celles du logo : sa longueur suit le nombre d'essais proposé par le plan. */
const CHAIN = `M0 24${Array.from({ length: ARCHES }, (_, index) => `a12 12 0 0 ${index % 2 ? 0 : 1} 24 0`).join('')}`;

const DEFAULT: PlanPresentation = { features: [], cta: 'Choisir ce plan', preset: { trials: 1, users: 1 } };

@Component({
  selector: 'section[appPlans]',
  imports: [RouterLink],
  template: `
    <div class="container">
      <h2>Nos plans</h2>
      <p class="section__lead">Deux chiffres suffisent pour choisir : vos essais et vos utilisateurs.</p>
      <div class="plans" id="plan-list">
        @for (card of cards(); track card.plan.id) {
          <article
            class="plan"
            data-spotlight
            [attr.data-plan]="card.plan.id"
            [class.plan--highlighted]="card.look.highlighted"
            [class.is-selected]="offer.hasChosen() && offer.plan().id === card.plan.id"
          >
            <div class="plan-chain" aria-hidden="true" [style.--ratio]="card.ratio">
              <svg viewBox="-5 6 394 36"><path [attr.d]="chain" /><path pathLength="1" [attr.d]="chain" /></svg>
            </div>
            <div class="plan__head">
              <h3>{{ card.plan.name }}</h3>
              @if (card.look.highlighted) {
                <span class="tag">Recommandé</span>
              }
            </div>
            <ul class="plan__limits">
              @for (limit of card.limits; track limit) {
                <li>{{ limit }}</li>
              }
            </ul>
            <p class="plan__price">{{ card.price }}</p>
            <p class="plan__note">{{ card.note }}</p>
            <ul class="plan__features">
              @for (feature of card.look.features; track feature) {
                <li>{{ feature }}</li>
              }
            </ul>
            <a
              class="button"
              routerLink="/"
              [class]="card.look.highlighted ? 'button--primary' : 'button--outline'"
              [fragment]="card.look.toContact ? 'contact' : 'demande'"
              (click)="choose(card.plan, card.look)"
              >{{ card.look.cta }}</a
            >
            <p class="plan__selected">Correspond à votre simulation</p>
          </article>
        }
      </div>
    </div>
  `,
})
export class Plans {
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
