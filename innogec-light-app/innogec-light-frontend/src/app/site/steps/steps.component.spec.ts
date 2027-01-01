import { open } from '../../../testing/page';
import { StepsComponent } from './steps.component';

describe('StepsComponent', () => {
  it('décrit huit étapes, avec une vérification du paiement à la main', async () => {
    const page = await open(StepsComponent);
    expect(page.all('li')).toHaveLength(8);
    expect(page.text).toContain('Notre équipe vérifie votre paiement à la main.');
  });
});
