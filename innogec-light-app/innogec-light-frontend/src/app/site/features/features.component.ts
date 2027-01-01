import { Component, computed, inject } from '@angular/core';

import { FEATURES } from '../../core/catalog';
import { ConfigStore } from '../../core/config.store';
import { planName } from '../../core/plans';
import { IconComponent } from '../../shared/icon/icon.component';

@Component({
  selector: 'section[appFeatures]',
  imports: [IconComponent],
  templateUrl: './features.component.html',
  styleUrl: './features.component.css',
})
export class FeaturesComponent {
  private readonly plans = inject(ConfigStore).plans;
  protected readonly features = computed(() =>
    FEATURES.map((feature) => ({
      ...feature,
      note: feature.fromPlan === this.plans()[0]?.id ? 'Tous les plans' : `Dès le plan ${planName(this.plans(), feature.fromPlan)}`,
    })),
  );
}
