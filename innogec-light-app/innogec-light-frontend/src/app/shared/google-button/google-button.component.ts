import { Component, inject, input, output } from '@angular/core';

import { SessionStore } from '../../core/session.store';

/** Bouton de connexion avec Google, avec le logo fourni par Google. */
@Component({
  selector: 'app-google-button',
  templateUrl: './google-button.component.html',
  styleUrl: './google-button.component.css',
})
export class GoogleButtonComponent {
  /** Page à ouvrir au retour. */
  readonly next = input('');
  /** Émis juste avant de quitter le site, pour garder une saisie en cours. */
  readonly leaving = output();
  private readonly session = inject(SessionStore);

  protected open(): void {
    this.leaving.emit();
    this.session.loginWithGoogle(this.next());
  }
}
