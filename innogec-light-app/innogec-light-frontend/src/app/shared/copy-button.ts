import { Component, inject, input } from '@angular/core';

import { Icon } from './icon';
import { Toasts } from './toasts';

@Component({
  selector: 'app-copy-button',
  imports: [Icon],
  host: { style: 'display: contents' },
  template: `<button class="copy-button" type="button" [attr.aria-label]="'Copier : ' + label()" (click)="copy()"><app-icon name="copy" /><span>Copier</span></button>`,
})
export class CopyButton {
  readonly label = input.required<string>();
  readonly text = input.required<string>();
  private readonly toasts = inject(Toasts);

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.text());
      this.toasts.show(`${this.label()} : copié`);
    } catch {
      this.toasts.show(`${this.label()} : copie impossible`, 'danger');
    }
  }
}
