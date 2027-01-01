import { Component, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';

import { LogoComponent } from '../../shared/logo/logo.component';

/** Cadre commun des pages de connexion, de mot de passe et de confirmation. */
@Component({
  selector: 'app-auth-page',
  imports: [LogoComponent, RouterLink],
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../../../styles/console.css', '../../../styles/motion.css', '../../../styles/console-theme.css', './auth-page.component.css'],
  host: { class: 'login-page' },
  templateUrl: './auth-page.component.html',
})
export class AuthPageComponent {}
