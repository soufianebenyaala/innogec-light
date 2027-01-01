import { TestBed } from '@angular/core/testing';

import { AuthService } from '../../core/services/auth.service';
import { SessionStore } from '../../core/session.store';
import { open } from '../../../testing/page';
import { GoogleButtonComponent } from './google-button.component';

describe('GoogleButtonComponent', () => {
  it('prévient la page, retient la destination, puis part chez Google', async () => {
    const page = await open(GoogleButtonComponent, { inputs: { next: '/espace/profil' } });
    const openGoogle = vi.spyOn(TestBed.inject(AuthService), 'openGoogle').mockReturnValue();
    const leaving = vi.fn();
    page.component.leaving.subscribe(leaving);
    await page.click('button');
    expect(leaving).toHaveBeenCalledOnce();
    expect(openGoogle).toHaveBeenCalledOnce();
    expect(TestBed.inject(SessionStore).takeNext()).toBe('/espace/profil');
  });
});
