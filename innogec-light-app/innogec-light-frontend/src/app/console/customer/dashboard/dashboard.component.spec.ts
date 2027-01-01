import { CustomerStore } from '../customer.store';
import { CUSTOMER, payableOf } from '../../../../testing/data';
import { open } from '../../../../testing/page';
import { CustomerDashboardComponent } from './dashboard.component';

describe('CustomerDashboardComponent', () => {
  it('met en avant la demande à régler', async () => {
    const page = await open(CustomerDashboardComponent, { account: CUSTOMER, providers: [CustomerStore], answers: { '/api/requests': [payableOf()], '/api/notifications': [] } });
    expect(page.find('h1').textContent).toBe('Bonjour Nour Essai');
    expect(page.find('.step--todo').textContent).toContain('À faire de votre côté');
    expect(page.button('Voir les instructions de paiement').getAttribute('href')).toBe('/espace/paiements?ref=IL-2027-0001');
  });

  it('invite à faire une première demande', async () => {
    const page = await open(CustomerDashboardComponent, { account: CUSTOMER, providers: [CustomerStore], answers: { '/api/requests': [], '/api/notifications': [] } });
    expect(page.text).toContain('Aucune demande');
    expect(page.text).toContain('Rien à faire pour le moment');
  });
});
