import { Component } from '@angular/core';

@Component({
  selector: 'app-skip-link',
  template: `<a class="skip-link" href="#contenu" (click)="focusContent($event)">Aller au contenu</a>`,
})
export class SkipLink {
  /** Une ancre seule rechargerait le site, à cause de l'adresse de base de l'application. */
  protected focusContent(event: Event): void {
    event.preventDefault();
    const content = document.getElementById('contenu');
    content?.focus();
    content?.scrollIntoView();
  }
}
