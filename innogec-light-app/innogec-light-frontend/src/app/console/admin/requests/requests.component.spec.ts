import { ADMIN } from '../../../../testing/data';
import { open } from '../../../../testing/page';
import { AdminRequestsComponent } from './requests.component';

describe('AdminRequestsComponent', () => {
  const summary = { reference: 'IL-2027-0001', organization: 'Clinique Neuve', fullName: 'Nour Essai', email: 'nour@clinique.fr', planId: 'pro', status: 'SUBMITTED', paymentStatus: 'NOT_REQUESTED', createdAt: '2027-01-01T10:00:00Z', updatedAt: '2027-01-01T10:00:00Z' };
  const answers = { '/api/admin/requests': [summary, { ...summary, reference: 'IL-2027-0002', organization: 'Hôpital Été', status: 'REJECTED' }] };

  it('cherche sans tenir compte des accents', async () => {
    const page = await open(AdminRequestsComponent, { account: ADMIN, answers });
    expect(page.all('tbody tr')).toHaveLength(2);
    await page.type('#search', 'hopital ete');
    expect(page.all('tbody tr')).toHaveLength(1);
    expect(page.find('.page-head__lead').textContent).toBe('1 demande sur 2');
    await page.click(page.button('Effacer les filtres'));
    expect(page.all('tbody tr')).toHaveLength(2);
  });

  it('applique le filtre ouvert depuis le tableau de bord', async () => {
    const page = await open(AdminRequestsComponent, { account: ADMIN, answers, inputs: { statut: 'REJECTED' } });
    expect(page.find('tbody').textContent).toContain('IL-2027-0002');
    expect(page.all('tbody tr')).toHaveLength(1);
  });
});
