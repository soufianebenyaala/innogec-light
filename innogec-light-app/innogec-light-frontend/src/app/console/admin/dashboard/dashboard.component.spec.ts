import { ADMIN } from '../../../../testing/data';
import { open } from '../../../../testing/page';
import { AdminDashboardComponent } from './dashboard.component';

describe('AdminDashboardComponent', () => {
  const summary = { reference: 'IL-2027-0001', organization: 'Clinique Neuve', fullName: 'Nour Essai', email: 'nour@clinique.fr', planId: 'pro', status: 'SUBMITTED', paymentStatus: 'NOT_REQUESTED', createdAt: '2027-01-01T10:00:00Z', updatedAt: '2027-01-01T10:00:00Z' };

  it('compte les demandes et indique la prochaine action', async () => {
    const page = await open(AdminDashboardComponent, { account: ADMIN, answers: { '/api/admin/requests': [summary, { ...summary, reference: 'IL-2027-0002', status: 'COMPLETED' }], '/api/admin/activity': [] } });
    expect(page.all('.queue li')).toHaveLength(1);
    expect(page.find('.queue').textContent).toContain('Prochaine action : demander le paiement');
    expect(page.find('.stat--work').getAttribute('href')).toBe('/administration/demandes?statut=SUBMITTED');
  });
});
