import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SessionStore } from '../core/session.store';

@Component({
  selector: 'footer[appSiteFooter]',
  imports: [RouterLink],
  template: `
    <div class="container footer__inner">
      <img src="assets/logo-inverse.svg" height="38" alt="Innogec Light" />
      <p>Une solution <a href="https://www.innosoft.fr/">Innosoft</a></p>
      <ul>
        <li><a href="mailto:Communication@innosoft.fr">Communication&#64;innosoft.fr</a></li>
        <li>
          @if (session.account()) {
            <a [routerLink]="session.home()">Mon compte</a>
          } @else {
            <a routerLink="/connexion">Connexion</a>
          }
        </li>
        <li><a href="https://www.innosoft.fr/protection-des-donnees-personnelles/">Données personnelles</a></li>
        <li>Mentions légales</li>
      </ul>
    </div>
  `,
})
export class SiteFooter {
  protected readonly session = inject(SessionStore);
}
