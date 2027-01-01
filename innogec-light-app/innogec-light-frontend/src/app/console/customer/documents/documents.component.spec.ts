import { CustomerStore } from '../customer.store';
import { CUSTOMER, PROOF, payableOf, requestOf } from '../../../../testing/data';
import { open } from '../../../../testing/page';
import { CustomerDocumentsComponent } from './documents.component';

describe('CustomerDocumentsComponent', () => {
  it('réunit les documents de toutes les demandes, du plus récent au plus ancien', async () => {
    const page = await open(CustomerDocumentsComponent, { account: CUSTOMER, providers: [CustomerStore], answers: { '/api/requests': [payableOf({ documents: [PROOF] }), requestOf({ reference: 'IL-2027-0002' })], '/api/notifications': [] } });
    expect(page.all('tbody tr')).toHaveLength(4);
    expect(page.find('tbody td').textContent).toBe('virement.pdf');
  });
});
