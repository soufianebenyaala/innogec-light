import { Component, inject, input } from '@angular/core';

import { IconComponent } from '../icon/icon.component';
import { ToastService } from '../toast.service';

@Component({
  selector: 'app-copy-button',
  imports: [IconComponent],
  host: { style: 'display: contents' },
  templateUrl: './copy-button.component.html',
  styleUrl: './copy-button.component.css',
})
export class CopyButtonComponent {
  readonly label = input.required<string>();
  readonly text = input.required<string>();
  private readonly toasts = inject(ToastService);

  protected async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.text());
      this.toasts.show(`${this.label()} : copié`);
    } catch {
      this.toasts.show(`${this.label()} : copie impossible`, 'danger');
    }
  }
}
