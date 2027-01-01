import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';

import { NewPasswordComponent } from './new-password.component';

/** Laisse la réponse du serveur atteindre la page. */
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('nouveau mot de passe', () => {
  async function open() {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { fragment: 'jeton-du-lien' } } },
      ],
    });
    const fixture = TestBed.createComponent(NewPasswordComponent);
    await fixture.whenStable();
    const page = fixture.nativeElement as HTMLElement;
    const submit = async (password: string) => {
      const input = page.querySelector<HTMLInputElement>('#password')!;
      input.value = password;
      input.dispatchEvent(new Event('input'));
      page.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
      await fixture.whenStable();
    };
    return { fixture, page, submit, server: TestBed.inject(HttpTestingController) };
  }

  it('refuse un mot de passe trop court sans appeler le serveur', async () => {
    const { page, submit, server } = await open();
    await submit('court');
    server.expectNone('/api/auth/reset-password');
    expect(page.textContent).toContain('10 à 72 caractères');
  });

  it('envoie le jeton du lien, puis propose de se connecter', async () => {
    const { fixture, page, submit, server } = await open();
    await submit('un-nouveau-mot-de-passe');
    const call = server.expectOne('/api/auth/reset-password');
    expect(call.request.body).toEqual({ token: 'jeton-du-lien', password: 'un-nouveau-mot-de-passe' });
    call.flush(null);
    await settle();
    await fixture.whenStable();
    expect(page.querySelector('h1')?.textContent).toBe('Votre mot de passe est changé');
  });

  it('explique un lien qui a déjà servi', async () => {
    const { fixture, page, submit, server } = await open();
    await submit('un-nouveau-mot-de-passe');
    server.expectOne('/api/auth/reset-password').flush({ detail: 'Ce lien a expiré ou a déjà servi.' }, { status: 410, statusText: 'Gone' });
    await settle();
    await fixture.whenStable();
    expect(page.querySelector('.form-status')?.textContent).toBe('Ce lien a expiré ou a déjà servi.');
  });
});
