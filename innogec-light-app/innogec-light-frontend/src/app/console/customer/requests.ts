import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ConfigStore } from '../../core/config.store';
import { formatDate, formatDateTime } from '../../core/format';
import { planName } from '../../core/plans';
import { REQUEST_STATUSES } from '../../core/workflow';
import { Badge } from '../../shared/badge';
import { EmptyState } from '../../shared/empty-state';
import { LoadState } from '../../shared/load-state';
import { CustomerStore } from './customer-area';

@Component({
  selector: 'app-customer-requests',
  imports: [Badge, EmptyState, LoadState, RouterLink],
  host: { class: 'page' },
  template: `
    <div class="page-head">
      <div>
        <h1>Mes demandes</h1>
        <p class="page-head__lead">Suivez chaque demande, de l’envoi à la décision finale.</p>
      </div>
      <a class="button button--outline" routerLink="/" fragment="simulateur">Nouvelle demande</a>
    </div>
    <app-load-state [resource]="store.requests" />
    @if (store.list().length) {
      <div class="table-wrap">
        <table class="table">
          <caption class="visually-hidden">Mes demandes</caption>
          <thead>
            <tr>
              <th scope="col">Référence</th>
              <th scope="col">Date</th>
              <th scope="col">Organisation</th>
              <th scope="col">Plan</th>
              <th scope="col">Statut</th>
              <th scope="col">Mise à jour</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            @for (request of store.list(); track request.reference) {
              <tr>
                <td data-label="Référence"><a class="text-link" [routerLink]="request.reference">{{ request.reference }}</a></td>
                <td data-label="Date">{{ date(request.createdAt) }}</td>
                <td data-label="Organisation">{{ request.form.organization }}</td>
                <td data-label="Plan">{{ planName(plans(), request.planId) }}</td>
                <td data-label="Statut"><app-badge [status]="statuses[request.status]" /></td>
                <td data-label="Mise à jour">{{ dateTime(request.updatedAt) }}</td>
                <td data-label="Action"><a class="text-link" [routerLink]="request.reference" [attr.aria-label]="'Voir le détail de ' + request.reference">Voir le détail</a></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    } @else if (store.requests.hasValue()) {
      <app-empty-state icon="requests" title="Aucune demande" text="Configurez votre abonnement pour envoyer votre première demande.">
        <a class="button button--outline" routerLink="/" fragment="tarifs">Choisir un plan</a>
      </app-empty-state>
    }
  `,
})
export class CustomerRequests {
  protected readonly store = inject(CustomerStore);
  protected readonly plans = inject(ConfigStore).plans;
  protected readonly planName = planName;
  protected readonly statuses = REQUEST_STATUSES;
  protected readonly date = formatDate;
  protected readonly dateTime = formatDateTime;
}
