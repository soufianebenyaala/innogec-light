import { open } from '../../../testing/page';
import { AuthPageComponent } from './auth-page.component';

describe('AuthPageComponent', () => {
  it('encadre les pages de connexion, avec un retour au site', async () => {
    const page = await open(AuthPageComponent);
    expect(page.find('.login__brand').getAttribute('href')).toBe('/');
    expect(page.find('.login__aside').getAttribute('aria-hidden')).toBe('true');
  });
});
