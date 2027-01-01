import { Component, inject, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { FormOption } from '../../../core/catalog';
import { ConfigStore } from '../../../core/config.store';
import { OfferStore } from '../../../core/offer.store';
import { optionNote } from '../../../core/plans';

/** Option de l’instance à cocher, avec le plan qui la comprend. */
@Component({
  selector: 'label[appOptionCheck]',
  imports: [ReactiveFormsModule],
  templateUrl: './option-check.component.html',
  styleUrl: './option-check.component.css',
})
export class OptionCheckComponent {
  readonly option = input.required<FormOption>();
  readonly control = input.required<FormControl<boolean>>();
  protected readonly offer = inject(OfferStore);
  protected readonly plans = inject(ConfigStore).plans;
  protected readonly note = optionNote;
}
