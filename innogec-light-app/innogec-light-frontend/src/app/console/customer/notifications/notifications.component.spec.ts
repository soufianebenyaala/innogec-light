import { CustomerStore } from '../customer.store';
import { CUSTOMER } from '../../../../testing/data';
import { open } from '../../../../testing/page';
import { CustomerNotificationsComponent } from './notifications.component';

describe('CustomerNotificationsComponent', () => {
  const notification = { id: 7, reference: 'IL-2027-0001', title: 'Paiement demandé', message: 'Consultez les instructions.', at: '2027-01-02T10:00:00Z', read: false };

  it('marque une notification comme lue, puis relit la liste', async () => {
    const page = await open(CustomerNotificationsComponent, { account: CUSTOMER, providers: [CustomerStore], answers: { '/api/requests': [], '/api/notifications': [notification] } });
    expect(page.find('.notification').classList).toContain('is-unread');
    await page.click(page.button('Marquer comme lue'));
    await page.reply('POST', '/api/notifications/7/read');
    await page.reply('GET', '/api/notifications', [{ ...notification, read: true }]);
    expect(page.has('.is-unread')).toBe(false);
    expect(page.text).not.toContain('Tout marquer comme lu');
  });
});
