import { ViewportScroller, registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localeFr from '@angular/common/locales/fr';
import { ApplicationConfig, LOCALE_ID, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling, withRouterConfig } from '@angular/router';

import { routes } from './app.routes';
import { authInterceptor } from './core/auth.interceptor';
import { ConfigStore } from './core/config.store';
import { SessionStore } from './core/session.store';

registerLocaleData(localeFr);

const SITE_HEADER_HEIGHT = 76;

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: LOCALE_ID, useValue: 'fr' },
    // Le jeton anti-CSRF du cookie XSRF-TOKEN est ajouté par défaut à chaque écriture.
    provideHttpClient(withInterceptors([authInterceptor])),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'enabled' }),
      // Cliquer deux fois sur la même rubrique doit y ramener.
      withRouterConfig({ onSameUrlNavigation: 'reload' }),
    ),
    provideAppInitializer(async () => {
      inject(ViewportScroller).setOffset([0, SITE_HEADER_HEIGHT]);
      await Promise.all([inject(ConfigStore).load(), inject(SessionStore).load()]);
    }),
  ],
};
