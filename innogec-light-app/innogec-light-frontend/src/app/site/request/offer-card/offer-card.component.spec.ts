import { open } from '../../../../testing/page';
import { OfferCardComponent } from './offer-card.component';

describe('OfferCardComponent', () => {
  it('résume l’offre et compte les champs obligatoires remplis', async () => {
    const page = await open(OfferCardComponent, { inputs: { required: [true, true, false] } });
    expect(page.find('.offer-card__plan').textContent).toBe('Essentiel');
    expect(page.all('.person.is-lit')).toHaveLength(2);
    expect(page.text).toContain('2 champs obligatoires sur 3');
  });
});
