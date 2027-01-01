import { Component, input } from '@angular/core';

import { IconName } from '../../core/icons';
import { IconComponent } from '../icon/icon.component';

/** Message affiché à la place d'une liste vide. Le contenu projeté est l'action proposée. */
@Component({
  selector: 'app-empty-state',
  imports: [IconComponent],
  host: { class: 'empty', style: 'display: block' },
  templateUrl: './empty-state.component.html',
  styleUrl: './empty-state.component.css',
})
export class EmptyStateComponent {
  readonly icon = input.required<IconName>();
  readonly title = input.required<string>();
  readonly text = input.required<string>();
}
