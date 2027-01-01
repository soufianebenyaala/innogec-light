import { Component } from '@angular/core';

@Component({
  selector: 'app-skip-link',
  templateUrl: './skip-link.component.html',
  styleUrl: './skip-link.component.css',
})
export class SkipLinkComponent {
  /** Une ancre seule rechargerait le site, à cause de l'adresse de base de l'application. */
  protected focusContent(event: Event): void {
    event.preventDefault();
    const content = document.getElementById('contenu');
    content?.focus();
    content?.scrollIntoView();
  }
}
