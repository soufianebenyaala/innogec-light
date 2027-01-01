import { Component, input } from '@angular/core';

import { IconName } from '../core/icons';
import { Icon } from './icon';

/** Message affiché à la place d'une liste vide. Le contenu projeté est l'action proposée. */
@Component({
  selector: 'app-empty-state',
  imports: [Icon],
  host: { class: 'empty', style: 'display: block' },
  template: `
    <span class="empty__icon"><app-icon [name]="icon()" /></span>
    <h3>{{ title() }}</h3>
    <p>{{ text() }}</p>
    <ng-content />
  `,
})
export class EmptyState {
  readonly icon = input.required<IconName>();
  readonly title = input.required<string>();
  readonly text = input.required<string>();
}
