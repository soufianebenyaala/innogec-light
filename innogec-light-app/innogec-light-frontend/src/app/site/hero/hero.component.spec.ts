import { open } from '../../../testing/page';
import { HeroComponent } from './hero.component';

describe('HeroComponent', () => {
  it('donne le délai de 24 heures avec sa réserve', async () => {
    const page = await open(HeroComponent);
    expect(page.find('h1').textContent).toContain('24');
    expect(page.find('#note-delai').textContent).toContain('Délai indicatif après validation de l’offre par un commercial.');
    expect(page.text).toContain('Illustration interactive avec données fictives.');
  });

  it('montre le calendrier sans animation si le système le demande', async () => {
    const page = await open(HeroComponent);
    expect(page.has('.motion-toggle')).toBe(false);
    expect(page.all('.visit.is-done').length).toBeGreaterThan(0);
  });
});
