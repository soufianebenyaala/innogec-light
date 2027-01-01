import { open } from '../../../testing/page';
import { SummaryListComponent } from './summary-list.component';

describe('SummaryListComponent', () => {
  it('n’affiche pas les lignes sans valeur', async () => {
    const rows = [['Plan', 'Pro'], ['Téléphone', ''], ['Montant', null], ['Essais', '4']];
    const page = await open(SummaryListComponent, { inputs: { rows } });
    expect(page.all('dt').map(({ textContent }) => textContent)).toEqual(['Plan', 'Essais']);
  });
});
