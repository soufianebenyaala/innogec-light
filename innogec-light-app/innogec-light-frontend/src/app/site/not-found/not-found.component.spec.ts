import { CUSTOMER } from '../../../testing/data';
import { open } from '../../../testing/page';
import { NotFoundComponent } from './not-found.component';

describe('NotFoundComponent', () => {
  it('propose de revenir au site ou de se connecter', async () => {
    const page = await open(NotFoundComponent);
    expect(page.find('h1').textContent).toBe('Page introuvable');
    expect(page.button('Retour à l’accueil').getAttribute('href')).toBe('/');
    expect(page.button('Connexion').getAttribute('href')).toBe('/connexion');
  });

  it('ramène une personne connectée à son espace', async () => {
    const page = await open(NotFoundComponent, { account: CUSTOMER });
    expect(page.button('Mon compte').getAttribute('href')).toBe('/espace');
  });
});
