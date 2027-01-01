import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { CONFIG } from '../testing/data';
import { AppComponent } from './app.component';
import { routes } from './app.routes';
import { ConfigStore } from './core/config.store';

describe('AppComponent', () => {
  async function start(isAvailable: boolean) {
    TestBed.configureTestingModule({ providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()] });
    const loading = TestBed.inject(ConfigStore).load();
    const call = TestBed.inject(HttpTestingController).expectOne('/api/config');
    if (isAvailable) call.flush(CONFIG);
    else call.flush(null, { status: 502, statusText: 'Bad Gateway' });
    await loading;
    const fixture = TestBed.createComponent(AppComponent);
    await fixture.whenStable();
    return { fixture, page: fixture.nativeElement as HTMLElement };
  }

  it('prévient quand le serveur ne répond pas', async () => {
    const { page } = await start(false);
    expect(page.querySelector('h1')?.textContent).toBe('Service momentanément indisponible');
  });

  it('affiche « Page introuvable » pour une adresse inconnue', async () => {
    const { fixture, page } = await start(true);
    await TestBed.inject(Router).navigateByUrl('/adresse-inconnue');
    await fixture.whenStable();
    expect(page.querySelector('h1')?.textContent).toBe('Page introuvable');
  });
});
