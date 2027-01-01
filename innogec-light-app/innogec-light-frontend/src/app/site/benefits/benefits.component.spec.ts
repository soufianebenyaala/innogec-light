import { open } from '../../../testing/page';
import { BenefitsComponent } from './benefits.component';

describe('BenefitsComponent', () => {
  it('présente les six avantages, sans affirmer l’hébergement HDS', async () => {
    const page = await open(BenefitsComponent);
    expect(page.all('.benefit')).toHaveLength(6);
    expect(page.text).toContain('à confirmer pour l’offre Light');
  });
});
