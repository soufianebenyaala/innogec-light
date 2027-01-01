import { open } from '../../../testing/page';
import { ForgotPasswordComponent } from './forgot-password.component';

describe('ForgotPasswordComponent', () => {
  it('contrôle l’adresse avant d’appeler le serveur', async () => {
    const page = await open(ForgotPasswordComponent);
    await page.click('button[type=submit]');
    page.expectNoCall('/api/auth/forgot-password');
    expect(page.has('[aria-invalid=true]')).toBe(true);
  });

  it('ne dit pas si le compte existe', async () => {
    const page = await open(ForgotPasswordComponent);
    await page.type('#email', 'nour@clinique.fr');
    await page.click('button[type=submit]');
    await page.reply('POST', '/api/auth/forgot-password');
    expect(page.text).toContain('Si un compte existe pour nour@clinique.fr');
  });

  it('prévient quand aucun e-mail ne peut partir', async () => {
    const page = await open(ForgotPasswordComponent, { config: { emails: false } });
    expect(page.has('form')).toBe(false);
  });
});
