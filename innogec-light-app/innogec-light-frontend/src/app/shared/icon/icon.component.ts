import { Component, computed, input } from '@angular/core';

import { ICONS, IconName } from '../../core/icons';

@Component({
  selector: 'app-icon',
  host: { style: 'display: contents' },
  templateUrl: './icon.component.html',
  styleUrl: './icon.component.css',
})
export class IconComponent {
  readonly name = input.required<IconName>();
  protected readonly path = computed(() => ICONS[this.name()]);
}
