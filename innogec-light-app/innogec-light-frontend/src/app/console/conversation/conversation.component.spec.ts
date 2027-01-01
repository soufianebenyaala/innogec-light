import { requestOf } from '../../../testing/data';
import { open } from '../../../testing/page';
import { ConversationComponent } from './conversation.component';

describe('ConversationComponent', () => {
  const comments = [{ by: 'CUSTOMER' as const, text: 'Bonjour', at: '2027-01-02T10:00:00Z' }];

  it('distingue ses propres messages de ceux de l’équipe', async () => {
    const page = await open(ConversationComponent, { inputs: { request: requestOf({ comments }), viewer: 'CUSTOMER' } });
    expect(page.find('.message--mine').textContent).toContain('Vous');
  });

  it('nomme le client quand l’administration lit', async () => {
    const page = await open(ConversationComponent, { inputs: { request: requestOf({ comments }), viewer: 'ADMIN' } });
    expect(page.text).toContain('Nour Essai');
    expect(page.has('.message--mine')).toBe(false);
  });

  it('dit quand il n’y a aucun message', async () => {
    const page = await open(ConversationComponent, { inputs: { request: requestOf(), viewer: 'ADMIN' } });
    expect(page.text).toBe('Aucun message pour le moment.');
  });
});
