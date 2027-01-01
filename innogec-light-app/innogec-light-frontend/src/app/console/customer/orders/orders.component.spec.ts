import { CustomerStore } from '../customer.store';
import { CUSTOMER, payableOf, requestOf } from '../../../../testing/data';
import { open } from '../../../../testing/page';
import { CustomerOrdersComponent } from './orders.component';

describe('CustomerOrdersComponent', () => {
  it('ne garde que les demandes à régler ou réglées', async () => {
    const page = await open(CustomerOrdersComponent, { account: CUSTOMER, providers: [CustomerStore], answers: { '/api/requests': [payableOf(), requestOf({ reference: 'IL-2027-0002' })], '/api/notifications': [] } });
    expect(page.all('tbody tr')).toHaveLength(1);
    expect(page.button('Voir le paiement').getAttribute('href')).toBe('/espace/paiements?ref=IL-2027-0001');
  });
});
