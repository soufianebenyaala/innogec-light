import { open } from '../../../testing/page';
import { ConfirmEmailComponent } from './confirm-email.component';

describe('ConfirmEmailComponent', () => {
  it('confirme l’adresse après un clic, avec le jeton du lien', async () => {
    const page = await open(ConfirmEmailComponent, { fragment: 'jeton' });
    page.expectNoCall('/api/auth/verify-email');
    await page.click('button');
    const call = await page.reply('POST', '/api/auth/verify-email');
    expect(call.request.body).toEqual({ token: 'jeton' });
    await page.reply('GET', '/api/auth/session', { account: null, canRefresh: false });
    expect(page.find('h1').textContent).toBe('Votre adresse est confirmée');
  });

  it('explique un lien expiré', async () => {
    const page = await open(ConfirmEmailComponent, { fragment: 'jeton' });
    await page.click('button');
    await page.reply('POST', '/api/auth/verify-email', { detail: 'Ce lien a expiré.' }, 410);
    expect(page.find('.form-status').textContent).toBe('Ce lien a expiré.');
    expect(page.text).toContain('recevoir un nouvel e-mail');
  });
});
