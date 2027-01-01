import { Directive, ElementRef, effect, inject, input } from '@angular/core';

import { SIMULATOR } from '../core/catalog';
import { Volumes } from '../core/models';
import { OfferStore } from '../core/offer.store';

/** Champ numérique relié aux volumes de l'offre : <input type="number" appVolume="trials"> */
@Directive({
  selector: 'input[appVolume]',
  host: {
    inputmode: 'numeric',
    step: '1',
    '[min]': 'limits.min',
    '[max]': 'limits.inputMax',
    '(input)': 'offer.setVolume(appVolume(), element.value)',
    '(change)': 'write()',
  },
})
export class VolumeInputDirective {
  readonly appVolume = input.required<keyof Volumes>();
  protected readonly limits = SIMULATOR;
  protected readonly offer = inject(OfferStore);
  protected readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;

  constructor() {
    effect(() => {
      this.offer.volumes();
      // Ne pas réécrire le champ pendant la frappe (saisie provisoire hors limites).
      if (document.activeElement !== this.element) this.write();
    });
  }

  protected write(): void {
    this.element.value = String(this.offer.volumes()[this.appVolume()]);
  }
}
