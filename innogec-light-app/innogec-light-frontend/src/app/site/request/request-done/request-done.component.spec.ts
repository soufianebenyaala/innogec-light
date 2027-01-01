import { open } from '../../../../testing/page';
import { RequestDoneComponent } from './request-done.component';

describe('RequestDoneComponent', () => {
  it('donne la référence et le chemin vers la demande', async () => {
    const page = await open(RequestDoneComponent, { inputs: { result: { reference: 'IL-2027-0001', title: 'Votre demande est envoyée', text: 'Notre équipe l’examine.' } } });
    expect(page.find('#done-reference').textContent).toBe('IL-2027-0001');
    expect(page.button('Accéder à mon espace client').getAttribute('href')).toBe('/espace/demandes/IL-2027-0001');
  });
});
