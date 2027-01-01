import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { formatDate } from '../../../core/format';
import { BadgeComponent } from '../../../shared/badge/badge.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadStateComponent } from '../../../shared/load-state/load-state.component';
import { DocumentActionComponent } from '../../document-action/document-action.component';
import { documentsOf } from '../../document-row';
import { CustomerStore } from '../customer.store';

@Component({
  selector: 'app-customer-documents',
  imports: [BadgeComponent, DocumentActionComponent, EmptyStateComponent, LoadStateComponent, RouterLink],
  host: { class: 'page' },
  templateUrl: './documents.component.html',
  styleUrl: './documents.component.css',
})
export class CustomerDocumentsComponent {
  protected readonly store = inject(CustomerStore);
  protected readonly rows = computed(() =>
    this.store
      .list()
      .flatMap(documentsOf)
      .sort((a, b) => b.at.localeCompare(a.at)),
  );
  protected readonly date = formatDate;
}
