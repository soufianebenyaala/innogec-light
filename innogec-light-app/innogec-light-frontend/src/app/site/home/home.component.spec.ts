import { open } from '../../../testing/page';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  it('réunit les sections du site dans l’ordre du menu', async () => {
    const page = await open(HomeComponent);
    expect(page.all('main > section').map(({ id }) => id)).toEqual([
      'accueil', 'avantages', 'vocabulaire', 'fonctionnalites', 'etapes', 'tarifs', 'simulateur', 'offre', 'faq', 'demande', 'contact',
    ]);
  });
});
