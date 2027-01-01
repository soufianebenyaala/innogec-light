import { Component, input } from '@angular/core';

import { StatusLook } from '../../core/workflow';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-badge',
  imports: [IconComponent],
  host: { style: 'display: contents' },
  templateUrl: './badge.component.html',
  styleUrl: './badge.component.css',
})
export class BadgeComponent {
  readonly status = input.required<StatusLook>();
}
