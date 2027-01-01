import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthPageComponent } from '../../console/auth-page/auth-page.component';
import { SessionStore } from '../../core/session.store';

/** Affichée pour toute adresse inconnue. */
@Component({
  selector: 'app-not-found',
  imports: [AuthPageComponent, RouterLink],
  templateUrl: './not-found.component.html',
  styleUrl: './not-found.component.css',
})
export class NotFoundComponent {
  protected readonly session = inject(SessionStore);
}
