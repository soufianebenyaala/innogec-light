import { TestBed } from '@angular/core/testing';

import { OfferStore } from '../../core/offer.store';
import { open } from '../../../testing/page';
import { PlansComponent } from './plans.component';

describe('PlansComponent', () => {
  it('affiche les plans du serveur sans inventer de prix', async () => {
    const page = await open(PlansComponent);
    expect(page.all('.plan h3').map(({ textContent }) => textContent)).toEqual(['Essentiel', 'Pro', 'Entreprise']);
    expect(page.all('.plan__price').map(({ textContent }) => textContent)).toEqual(['[PRIX] / mois', '[PRIX] / mois', 'Sur devis']);
  });

  it('reporte le plan choisi dans la simulation', async () => {
    const page = await open(PlansComponent);
    await page.click(page.button('Choisir Pro'));
    expect(TestBed.inject(OfferStore).plan().id).toBe('pro');
    expect(page.find('.is-selected').dataset['plan']).toBe('pro');
  });
});
