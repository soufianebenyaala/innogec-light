import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { plural } from '../../../core/format';
import { OfferStore } from '../../../core/offer.store';
import { priceLabel, volumesLabel } from '../../../core/plans';

/** Offre simulée et avancement des champs obligatoires. */
@Component({
  selector: 'div[appOfferCard]',
  imports: [RouterLink],
  templateUrl: './offer-card.component.html',
  styleUrl: './offer-card.component.css',
})
export class OfferCardComponent {
  /** Un élément par champ obligatoire : vrai s'il est rempli. */
  readonly required = input.required<boolean[]>();
  protected readonly offer = inject(OfferStore);
  protected readonly details = computed(() => `${volumesLabel(this.offer.volumes())} · ${priceLabel(this.offer.plan())}`);
  protected readonly progressText = computed(() => {
    const count = this.required().filter(Boolean).length;
    return `${plural(count, 'champ')} obligatoire${count > 1 ? 's' : ''} sur ${this.required().length}`;
  });
}
