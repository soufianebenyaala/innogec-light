import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { formatDate } from '../../core/format';
import { Badge } from '../../shared/badge';
import { EmptyState } from '../../shared/empty-state';
import { LoadState } from '../../shared/load-state';
import { DocumentAction, documentsOf } from '../documents';
import { CustomerStore } from './customer-area';

@Component({
  selector: 'app-customer-documents',
  imports: [Badge, DocumentAction, EmptyState, LoadState, RouterLink],
  host: { class: 'page' },
  template: `
    <div class="page-head">
      <div>
        <h1>Documents</h1>
        <p class="page-head__lead">Vos justificatifs, récapitulatifs et instructions de paiement.</p>
      </div>
    </div>
    <app-load-state [resource]="store.requests" />
    @if (rows().length) {
      <div class="table-wrap">
        <table class="table">
          <caption class="visually-hidden">Mes documents</caption>
          <thead>
            <tr>
              <th scope="col">Document</th>
              <th scope="col">Type</th>
              <th scope="col">Date</th>
              <th scope="col">Demande</th>
              <th scope="col">Statut</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track row.id) {
              <tr>
                <td data-label="Document">{{ row.name }}</td>
                <td data-label="Type">{{ row.type }}</td>
                <td data-label="Date">{{ date(row.at) }}</td>
                <td data-label="Demande"><a class="text-link" [routerLink]="['/espace/demandes', row.request.reference]">{{ row.request.reference }}</a></td>
                <td data-label="Statut"><app-badge [status]="row.status" /></td>
                <td data-label="Action"><app-document-action [row]="row" /></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    } @else if (store.requests.hasValue()) {
      <app-empty-state icon="file" title="Aucun document" text="Vos justificatifs et récapitulatifs apparaîtront ici.">
        <a class="button button--outline" routerLink="/espace/demandes">Voir mes demandes</a>
      </app-empty-state>
    }
  `,
})
export class CustomerDocuments {
  protected readonly store = inject(CustomerStore);
  protected readonly rows = computed(() =>
    this.store
      .list()
      .flatMap(documentsOf)
      .sort((a, b) => b.at.localeCompare(a.at)),
  );
  protected readonly date = formatDate;
}
