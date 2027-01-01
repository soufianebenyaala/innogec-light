import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { CUSTOMER } from '../../../testing/data';
import { open } from '../../../testing/page';
import { ShellComponent } from './shell.component';

describe('ShellComponent', () => {
  const inputs = { space: 'Espace client', menu: [{ label: 'Notifications', icon: 'bell', path: '/espace/notifications', hasCount: true }], unread: 2 };

  it('affiche le menu, le compte et les notifications non lues', async () => {
    const page = await open(ShellComponent, { account: CUSTOMER, inputs });
    expect(page.find('.sidebar .count').textContent).toBe('2');
    expect(page.find('.avatar').textContent).toBe('NE');
    expect(page.has('app-email-banner')).toBe(false);
  });

  it('rappelle de confirmer l’adresse', async () => {
    const page = await open(ShellComponent, { account: { ...CUSTOMER, emailVerified: false }, inputs });
    expect(page.has('app-email-banner')).toBe(true);
  });

  it('déconnecte, puis ouvre la page de connexion', async () => {
    const page = await open(ShellComponent, { account: CUSTOMER, inputs });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    await page.click('.sidebar__logout');
    await page.reply('POST', '/api/auth/logout');
    expect(navigate).toHaveBeenCalledWith(['/connexion']);
  });
});
