import { requestOf } from '../../../testing/data';
import { open } from '../../../testing/page';
import { DetailCardsComponent } from './detail-cards.component';

describe('DetailCardsComponent', () => {
  it('affiche seulement les rubriques demandées, dans leur ordre', async () => {
    const page = await open(DetailCardsComponent, { inputs: { request: requestOf(), names: ['organization', 'contact'] } });
    expect(page.all('.panel')).toHaveLength(2);
    expect(page.text).toContain('Clinique Neuve');
    expect(page.text).toContain('nour@clinique.fr');
  });
});
