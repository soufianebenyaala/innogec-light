import { open } from '../../../testing/page';
import { ContactComponent } from './contact.component';

describe('ContactComponent', () => {
  it('contrôle la saisie, puis envoie le message au serveur', async () => {
    const page = await open(ContactComponent);
    await page.click(page.button('Envoyer mon message'));
    page.expectNoCall('/api/contact');
    expect(page.find('.form-status').textContent).toBe('3 champs sont à corriger avant de continuer.');

    await page.type('#contactName', 'Nour');
    await page.type('#contactEmail', 'nour@clinique.fr');
    await page.type('#contactMessage', 'Bonjour');
    await page.click(page.button('Envoyer mon message'));
    const call = await page.reply('POST', '/api/contact');
    expect(call.request.body).toMatchObject({ name: 'Nour', message: 'Bonjour' });
    expect(page.find('h3').textContent).toBe('Votre message est envoyé');
  });
});
