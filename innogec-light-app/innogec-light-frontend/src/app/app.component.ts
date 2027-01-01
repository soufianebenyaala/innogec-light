import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { ConfigStore } from './core/config.store';
import { ToastListComponent } from './shared/toast-list/toast-list.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastListComponent],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css',
})
export class AppComponent {
  protected readonly config = inject(ConfigStore);

  protected retry(): void {
    window.location.reload();
  }
}
