import { Component, inject, input } from '@angular/core';

import { LANGUAGES } from '../../../core/catalog';
import { today } from '../../../core/format';
import { OfferStore } from '../../../core/offer.store';
import { FieldComponent } from '../../../shared/field/field.component';
import { ReplayDirective } from '../../../shared/replay.directive';
import { VolumeInputDirective } from '../../volume-input.directive';
import { RequestFormGroup } from '../request-form';

/** Étape 2 : volumes de l’abonnement et identité de l’instance. */
@Component({
  selector: 'section[appSubscriptionStep]',
  imports: [FieldComponent, ReplayDirective, VolumeInputDirective],
  templateUrl: './subscription-step.component.html',
  styleUrl: './subscription-step.component.css',
})
export class SubscriptionStepComponent {
  readonly form = input.required<RequestFormGroup>();
  protected readonly offer = inject(OfferStore);
  protected readonly languages = LANGUAGES;
  protected readonly today = today();
}
