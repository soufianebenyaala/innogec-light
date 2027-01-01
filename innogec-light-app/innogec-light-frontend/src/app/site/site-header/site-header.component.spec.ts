import { CUSTOMER } from '../../../testing/data';
import { open } from '../../../testing/page';
import { SiteHeaderComponent } from './site-header.component';

describe('SiteHeaderComponent', () => {
  it('ouvre le menu, puis le ferme avec Échap', async () => {
    const page = await open(SiteHeaderComponent);
    const toggle = page.find('.menu-toggle');
    await page.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await page.settle();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('n’ouvre qu’un sous-menu à la fois', async () => {
    const page = await open(SiteHeaderComponent);
    const [first, second] = page.all('.nav__more');
    await page.click(first);
    await page.click(second);
    expect([first, second].map((button) => button.getAttribute('aria-expanded'))).toEqual(['false', 'true']);
  });

  it('mène à l’espace de la personne connectée', async () => {
    const page = await open(SiteHeaderComponent, { account: CUSTOMER });
    expect(page.find('.nav__account').getAttribute('href')).toBe('/espace');
  });
});
