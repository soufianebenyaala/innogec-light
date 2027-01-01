import { CUSTOMER } from '../../../../testing/data';
import { open } from '../../../../testing/page';
import { AccountStepComponent } from './account-step.component';

describe('AccountStepComponent', () => {
  const inputs = { profile: CUSTOMER.profile, next: '/' };

  it('crée un compte avec les coordonnées de la demande', async () => {
    const page = await open(AccountStepComponent, { inputs });
    expect(page.find<HTMLInputElement>('#account-email').value).toBe('nour@clinique.fr');
    await page.type('#account-password', 'un-mot-de-passe');
    const connecting = page.component.connect();
    const call = await page.reply('POST', '/api/auth/register');
    await page.reply('GET', '/api/auth/session', { account: CUSTOMER, canRefresh: true });
    expect(call.request.body).toEqual({ email: 'nour@clinique.fr', password: 'un-mot-de-passe', profile: CUSTOMER.profile });
    expect(await connecting).toBe(true);
  });

  it('connecte un compte existant', async () => {
    const page = await open(AccountStepComponent, { inputs });
    await page.click(page.button('Me connecter'));
    await page.type('#account-password', 'court');
    const connecting = page.component.connect();
    await page.reply('POST', '/api/auth/login');
    await page.reply('GET', '/api/auth/session', { account: CUSTOMER, canRefresh: true });
    expect(await connecting).toBe(true);
  });
});
