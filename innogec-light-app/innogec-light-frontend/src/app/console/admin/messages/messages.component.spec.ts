import { ADMIN } from '../../../../testing/data';
import { open } from '../../../../testing/page';
import { AdminMessagesComponent } from './messages.component';

describe('AdminMessagesComponent', () => {
  const message = { id: 3, name: 'Nour', email: 'nour@clinique.fr', organization: '', topic: 'Autre question', message: 'Bonjour', at: '2027-01-01T10:00:00Z', handled: false };

  it('marque un message comme traité', async () => {
    const page = await open(AdminMessagesComponent, { account: ADMIN, answers: { '/api/admin/messages': [message] } });
    expect(page.button('Répondre à nour@clinique.fr').getAttribute('href')).toBe('mailto:nour@clinique.fr');
    await page.click(page.button('Marquer comme traité'));
    await page.reply('POST', '/api/admin/messages/3/handled');
    await page.reply('GET', '/api/admin/messages', [{ ...message, handled: true }]);
    expect(page.has('.is-unread')).toBe(false);
  });
});
