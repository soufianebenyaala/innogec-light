import { Component, inject } from '@angular/core';

import { IconComponent } from '../icon/icon.component';
import { ToastService } from '../toast.service';

@Component({
  selector: 'app-toasts',
  imports: [IconComponent],
  templateUrl: './toast-list.component.html',
  styleUrl: './toast-list.component.css',
})
export class ToastListComponent {
  protected readonly toasts = inject(ToastService);
}
