import { Component, input } from '@angular/core';

import { StatusLook } from '../core/workflow';
import { Icon } from './icon';

@Component({
  selector: 'app-badge',
  imports: [Icon],
  host: { style: 'display: contents' },
  template: `<span class="badge badge--{{ status().tone }}"><app-icon [name]="status().icon" /><span>{{ status().label }}</span></span>`,
})
export class Badge {
  readonly status = input.required<StatusLook>();
}
