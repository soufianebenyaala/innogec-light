import { open } from '../../../testing/page';
import { FeaturesComponent } from './features.component';

describe('FeaturesComponent', () => {
  it('indique le premier plan qui comprend chaque fonction', async () => {
    const page = await open(FeaturesComponent);
    const plans = page.all('.feature__plan').map(({ textContent }) => textContent);
    expect(plans).toHaveLength(6);
    expect(plans[0]).toBe('Tous les plans');
    expect(plans.at(-1)).toBe('Dès le plan Entreprise');
  });
});
