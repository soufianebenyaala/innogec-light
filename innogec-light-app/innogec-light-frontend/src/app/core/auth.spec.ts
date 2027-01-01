import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { firstValueFrom } from 'rxjs';

import { authInterceptor } from './auth.interceptor';
import { roleGuard } from './role.guard';
import { Role } from './models';
import { SessionStore } from './session.store';

const REFUSED = { status: 401, statusText: 'Unauthorized' };
const addressOf = (result: unknown) => TestBed.inject(Router).serializeUrl(result as UrlTree);
const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('connexion', () => {
  let http: HttpClient;
  let server: HttpTestingController;
  let session: SessionStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    server = TestBed.inject(HttpTestingController);
    session = TestBed.inject(SessionStore);
  });

  afterEach(() => server.verify());

  async function loginAs(role: Role): Promise<void> {
    const loading = session.load();
    server.expectOne('/api/auth/session').flush({ account: { role, email: 'a@b.fr', emailVerified: false, profile: {} }, canRefresh: true });
    await loading;
  }

  it('renouvelle le jeton une seule fois pour deux requêtes, puis les rejoue', async () => {
    const answers = Promise.all([firstValueFrom(http.get('/api/requests')), firstValueFrom(http.get('/api/notifications'))]);
    server.expectOne('/api/requests').flush(null, REFUSED);
    server.expectOne('/api/notifications').flush(null, REFUSED);
    server.expectOne('/api/auth/refresh').flush(null);
    await settle();
    server.expectOne('/api/requests').flush(['demande']);
    server.expectOne('/api/notifications').flush(['notification']);
    expect(await answers).toEqual([['demande'], ['notification']]);
  });

  it('oublie le compte quand la connexion est terminée', async () => {
    await loginAs('CUSTOMER');
    const answer = firstValueFrom(http.get('/api/requests'));
    server.expectOne('/api/requests').flush(null, REFUSED);
    server.expectOne('/api/auth/refresh').flush(null, REFUSED);
    await expect(answer).rejects.toMatchObject({ status: 401 });
    expect(session.account()).toBeNull();
  });

  it('garde le compte quand le serveur ne répond pas', async () => {
    await loginAs('CUSTOMER');
    const answer = firstValueFrom(http.get('/api/requests'));
    server.expectOne('/api/requests').flush(null, REFUSED);
    server.expectOne('/api/auth/refresh').flush(null, { status: 502, statusText: 'Bad Gateway' });
    await expect(answer).rejects.toBeTruthy();
    expect(session.account()).not.toBeNull();
  });

  it('reconnaît l’adresse confirmée sans fermer la connexion', async () => {
    await loginAs('CUSTOMER');
    const confirming = session.confirmEmail('jeton');
    const request = server.expectOne('/api/auth/verify-email');
    expect(request.request.body).toEqual({ token: 'jeton' });
    request.flush(null);
    await settle();
    server.expectOne('/api/auth/session').flush({ account: { role: 'CUSTOMER', email: 'a@b.fr', emailVerified: true, profile: {} }, canRefresh: false });
    await confirming;
    expect(session.account()?.emailVerified).toBe(true);
  });

  it('garde le compte si sa relecture échoue', async () => {
    await loginAs('CUSTOMER');
    const updating = session.update();
    server.expectOne('/api/auth/session').flush(null, { status: 502, statusText: 'Bad Gateway' });
    await updating;
    expect(session.account()).not.toBeNull();
  });

  it('oublie le compte après un changement de mot de passe', async () => {
    await loginAs('CUSTOMER');
    const resetting = session.resetPassword('jeton', 'un-nouveau-mot-de-passe');
    server.expectOne('/api/auth/reset-password').flush(null);
    await resetting;
    expect(session.account()).toBeNull();
  });

  it('réserve chaque console à son rôle', async () => {
    const open = (role: Role) =>
      TestBed.runInInjectionContext(() => roleGuard(role)({} as ActivatedRouteSnapshot, { url: '/espace/demandes' } as RouterStateSnapshot));
    expect(addressOf(open('CUSTOMER'))).toBe('/connexion?suite=%2Fespace%2Fdemandes');
    await loginAs('CUSTOMER');
    expect(open('CUSTOMER')).toBe(true);
    expect(addressOf(open('ADMIN'))).toBe('/espace');
  });
});
