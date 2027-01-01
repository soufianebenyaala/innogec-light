import { Component, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Logo } from '../shared/logo';

/** Cadre commun des pages de connexion, de mot de passe et de confirmation. */
@Component({
  selector: 'app-auth-page',
  imports: [Logo, RouterLink],
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../../styles/console.css', '../../styles/motion.css', '../../styles/console-theme.css'],
  host: { class: 'login-page' },
  template: `
    <main class="login">
      <section class="login__form">
        <a class="login__brand" routerLink="/"><app-logo label="Innogec Light, retour au site" [width]="236" [height]="42" /></a>
        <ng-content />
      </section>
      <aside class="login__aside" aria-hidden="true">
        <div class="login__art"><app-logo [markOnly]="true" /></div>
        <p>Votre demande, étape par étape.</p>
      </aside>
    </main>
  `,
})
export class AuthPage {}
