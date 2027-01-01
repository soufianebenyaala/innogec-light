import { Component, computed, inject } from '@angular/core';

import { FEATURES } from '../core/catalog';
import { ConfigStore } from '../core/config.store';
import { planName } from '../core/plans';
import { Icon } from '../shared/icon';

@Component({
  selector: 'section[appFeatures]',
  imports: [Icon],
  template: `
    <div class="container">
      <h2>Ce que comprend Innogec Light</h2>
      <p class="section__lead">L’essentiel dès le premier plan, le reste quand vous en avez besoin.</p>
      <ul class="features" id="feature-list">
        @for (feature of features(); track feature.title) {
          <li class="feature" [attr.data-from]="feature.fromPlan">
            <span class="feature__icon"><app-icon [name]="feature.icon" /></span>
            <h3>{{ feature.title }}</h3>
            <p>{{ feature.text }}</p>
            <span class="feature__plan">{{ feature.note }}</span>
          </li>
        }
      </ul>
    </div>
  `,
})
export class Features {
  private readonly plans = inject(ConfigStore).plans;
  protected readonly features = computed(() =>
    FEATURES.map((feature) => ({
      ...feature,
      note: feature.fromPlan === this.plans()[0]?.id ? 'Tous les plans' : `Dès le plan ${planName(this.plans(), feature.fromPlan)}`,
    })),
  );
}
