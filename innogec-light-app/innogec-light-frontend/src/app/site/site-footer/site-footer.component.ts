import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SessionStore } from '../../core/session.store';

@Component({
  selector: 'footer[appSiteFooter]',
  imports: [RouterLink],
  templateUrl: './site-footer.component.html',
  styleUrl: './site-footer.component.css',
})
export class SiteFooterComponent {
  protected readonly session = inject(SessionStore);
}
