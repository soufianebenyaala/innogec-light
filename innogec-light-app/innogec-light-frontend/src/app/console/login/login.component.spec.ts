import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { CUSTOMER } from '../../../testing/data';
import { Page, open } from '../../../testing/page';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  const submit = async (page: Page<LoginComponent>) => {
    await page.type('#email', 'nour@clinique.fr');
    await page.type('#password', 'un-mot-de-passe');
    await page.click('button[type=submit]');
  };
  const openLogin = async (suite?: string) => {
    const page = await open(LoginComponent, { inputs: { suite } });
    return { page, navigate: vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true) };
  };

  it('connecte, puis ouvre la page demandée', async () => {
    const { page, navigate } = await openLogin('/espace/paiements');
    await submit(page);
    await page.reply('POST', '/api/auth/login');
    await page.reply('GET', '/api/auth/session', { account: CUSTOMER, canRefresh: true });
    expect(navigate).toHaveBeenCalledWith('/espace/paiements');
  });

  it('refuse une destination hors de l’espace du compte', async () => {
    const { page, navigate } = await openLogin('//site-inconnu.fr');
    await submit(page);
    await page.reply('POST', '/api/auth/login');
    await page.reply('GET', '/api/auth/session', { account: CUSTOMER, canRefresh: true });
    expect(navigate).toHaveBeenCalledWith('/espace');
  });

  it('affiche le refus du serveur', async () => {
    const { page } = await openLogin();
    await submit(page);
    await page.reply('POST', '/api/auth/login', { detail: 'E-mail ou mot de passe incorrect.' }, 401);
    expect(page.find('.form-status').textContent).toBe('E-mail ou mot de passe incorrect.');
  });

  it('montre Google et les comptes de démonstration seulement s’ils sont activés', async () => {
    const { page } = await openLogin();
    expect(page.has('app-google-button')).toBe(false);
    expect(page.has('.demo-accounts')).toBe(false);
    TestBed.resetTestingModule();
    const demo = await open(LoginComponent, { config: { demo: true, googleLogin: true } });
    expect(demo.has('app-google-button')).toBe(true);
    expect(demo.has('.demo-accounts')).toBe(true);
  });
});
