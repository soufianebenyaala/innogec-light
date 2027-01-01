import { PROOF, payableOf } from '../../../testing/data';
import { open } from '../../../testing/page';
import { DocumentListComponent } from './document-list.component';

describe('DocumentListComponent', () => {
  const request = payableOf({ documents: [PROOF] });

  it('liste les fichiers, le récapitulatif et les instructions', async () => {
    const page = await open(DocumentListComponent, { inputs: { request } });
    expect(page.all('strong').map(({ textContent }) => textContent)).toEqual(['virement.pdf', 'Instructions de paiement PAY-0001', 'Récapitulatif IL-2027-0001']);
  });

  it('cache les instructions à l’administration', async () => {
    const page = await open(DocumentListComponent, { inputs: { request, withInstructions: false } });
    expect(page.all('li')).toHaveLength(2);
    expect(page.text).not.toContain('Instructions');
  });
});
