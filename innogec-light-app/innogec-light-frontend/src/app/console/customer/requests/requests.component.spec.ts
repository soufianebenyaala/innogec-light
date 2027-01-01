import { CustomerStore } from '../customer.store';
import { CUSTOMER, requestOf } from '../../../../testing/data';
import { open } from '../../../../testing/page';
import { CustomerRequestsComponent } from './requests.component';

describe('CustomerRequestsComponent', () => {
  it('liste les demandes reçues du serveur', async () => {
    const page = await open(CustomerRequestsComponent, { account: CUSTOMER, providers: [CustomerStore], answers: { '/api/requests': [requestOf()], '/api/notifications': [] } });
    expect(page.text).toContain('IL-2027-0001');
    expect(page.text).toContain('Demande envoyée');
  });

  it('propose de choisir un plan quand il n’y en a aucune', async () => {
    const page = await open(CustomerRequestsComponent, { account: CUSTOMER, providers: [CustomerStore], answers: { '/api/requests': [], '/api/notifications': [] } });
    expect(page.button('Choisir un plan')).toBeTruthy();
  });
});
