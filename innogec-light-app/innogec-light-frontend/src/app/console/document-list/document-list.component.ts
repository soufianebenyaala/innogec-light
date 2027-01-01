import { Component, computed, input } from '@angular/core';

import { formatDate } from '../../core/format';
import { SubscriptionRequest } from '../../core/models';
import { BadgeComponent } from '../../shared/badge/badge.component';
import { IconComponent } from '../../shared/icon/icon.component';
import { DocumentActionComponent } from '../document-action/document-action.component';
import { documentsOf } from '../document-row';

@Component({
  selector: 'app-document-list',
  imports: [BadgeComponent, DocumentActionComponent, IconComponent],
  templateUrl: './document-list.component.html',
  styleUrl: './document-list.component.css',
})
export class DocumentListComponent {
  readonly request = input.required<SubscriptionRequest>();
  /** Les instructions de paiement ne s'ouvrent que dans l'espace client. */
  readonly withInstructions = input(true);
  protected readonly rows = computed(() => documentsOf(this.request()).filter(({ action }) => this.withInstructions() || action !== 'instructions'));
  protected readonly date = formatDate;
}
