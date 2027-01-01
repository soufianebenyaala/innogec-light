import { CUSTOMER } from '../../../../testing/data';
import { open } from '../../../../testing/page';
import { CustomerAreaComponent } from './customer-area.component';

describe('CustomerAreaComponent', () => {
  it('ouvre l’espace client avec ses sept pages et son compteur', async () => {
    const notification = { id: 1, reference: 'IL-2027-0001', title: 'Paiement', message: '', at: '2027-01-02T10:00:00Z', read: false };
    const page = await open(CustomerAreaComponent, { account: CUSTOMER, answers: { '/api/requests': [], '/api/notifications': [notification] } });
    expect(page.all('.sidebar nav a')).toHaveLength(7);
    expect(page.find('.topbar .count').textContent).toBe('1');
  });
});
