import { ADMIN } from '../../../testing/data';
import { open } from '../../../testing/page';
import { SiteFooterComponent } from './site-footer.component';

describe('SiteFooterComponent', () => {
  it('mène à la connexion, ou au compte ouvert', async () => {
    const page = await open(SiteFooterComponent, { account: ADMIN });
    expect(page.button('Mon compte').getAttribute('href')).toBe('/administration');
    expect(page.text).not.toContain('Connexion');
  });
});
