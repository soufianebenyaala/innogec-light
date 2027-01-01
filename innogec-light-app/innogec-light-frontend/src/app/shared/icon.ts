import { Component, computed, input } from '@angular/core';

import { ICONS, IconName } from '../core/icons';

@Component({
  selector: 'app-icon',
  host: { style: 'display: contents' },
  template: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="path()" pathLength="1" /></svg>`,
})
export class Icon {
  readonly name = input.required<IconName>();
  protected readonly path = computed(() => ICONS[this.name()]);
}
