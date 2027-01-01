import { CUSTOMER } from '../../../../testing/data';
import { open } from '../../../../testing/page';
import { CustomerProfileComponent } from './profile.component';

describe('CustomerProfileComponent', () => {
  it('préremplit, contrôle et enregistre les coordonnées', async () => {
    const page = await open(CustomerProfileComponent, { account: CUSTOMER });
    expect(page.find<HTMLInputElement>('#organization').value).toBe('Clinique Neuve');

    await page.type('#country', '');
    await page.click(page.button('Enregistrer'));
    page.expectNoCall('/api/profile');
    expect(page.find('.form-status').textContent).toBe('Un champ est à corriger avant de continuer.');

    await page.type('#country', 'Belgique');
    await page.click(page.button('Enregistrer'));
    const call = await page.reply('PUT', '/api/profile');
    expect(call.request.body).toMatchObject({ country: 'Belgique', fullName: 'Nour Essai' });
  });
});
