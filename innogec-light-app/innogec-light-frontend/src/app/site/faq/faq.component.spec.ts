import { open } from '../../../testing/page';
import { FaqComponent } from './faq.component';

describe('FaqComponent', () => {
  it('n’ouvre qu’une réponse à la fois', async () => {
    const page = await open(FaqComponent);
    const opened = () => page.all('button').map((button) => button.getAttribute('aria-expanded'));
    await page.click('#faq-question-2');
    expect(opened().filter((state) => state === 'true')).toHaveLength(1);
    expect(opened()[2]).toBe('true');
    await page.click('#faq-question-2');
    expect(opened()).not.toContain('true');
  });

  it('cite les limites des plans et aucun prix inventé', async () => {
    const page = await open(FaqComponent);
    expect(page.text).toContain('Essentiel va jusqu’à 10 essais et 10 utilisateurs.');
    expect(page.text).toContain('Les tarifs restent à définir');
  });
});
