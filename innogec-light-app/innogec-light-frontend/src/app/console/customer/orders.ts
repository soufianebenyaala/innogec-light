import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ConfigStore } from '../../core/config.store';
import { formatAmount, formatDate } from '../../core/format';
import { planName, volumesLabel } from '../../core/plans';
import { PAYMENT_STATUSES } from '../../core/workflow';
import { Badge } from '../../shared/badge';
import { EmptyState } from '../../shared/empty-state';
import { LoadState } from '../../shared/load-state';
import { CustomerStore } from './customer-area';

@Component({
  selector: 'app-customer-orders',
  imports: [Badge, EmptyState, LoadState, RouterLink],
  host: { class: 'page' },
  template: `
    <div class="page-head">
      <div>
        <h1>Commandes</h1>
        <p class="page-head__lead">Les demandes que notre équipe vous a invité à régler.</p>
      </div>
    </div>
    <app-load-state [resource]="store.requests" />
    @if (store.orders().length) {
      <div class="table-wrap">
        <table class="table">
          <caption class="visually-hidden">Mes commandes</caption>
          <thead>
            <tr>
              <th scope="col">Demande</th>
              <th scope="col">Plan</th>
              <th scope="col">Volumes</th>
              <th scope="col">Montant</th>
              <th scope="col">Paiement</th>
              <th scope="col">Commandé le</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            @for (order of store.orders(); track order.reference) {
              <tr>
                <td data-label="Demande"><a class="text-link" [routerLink]="['/espace/demandes', order.reference]">{{ order.reference }}</a></td>
                <td data-label="Plan">{{ planName(plans(), order.planId) }}</td>
                <td data-label="Volumes">{{ volumes(order) }}</td>
                <td data-label="Montant">{{ amount(order.payment.amount) }}</td>
                <td data-label="Paiement"><app-badge [status]="statuses[order.paymentStatus]" /></td>
                <td data-label="Commandé le">{{ date(order.payment.requestedAt!) }}</td>
                <td data-label="Action">
                  <a class="text-link" routerLink="/espace/paiements" [queryParams]="{ ref: order.reference }" [attr.aria-label]="'Voir le paiement de ' + order.reference">Voir le paiement</a>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    } @else if (store.requests.hasValue()) {
      <app-empty-state icon="orders" title="Aucune commande" text="Une commande apparaît quand notre équipe a examiné votre demande et vous invite à payer.">
        <a class="button button--outline" routerLink="/espace/demandes">Voir mes demandes</a>
      </app-empty-state>
    }
  `,
})
export class CustomerOrders {
  protected readonly store = inject(CustomerStore);
  protected readonly plans = inject(ConfigStore).plans;
  protected readonly planName = planName;
  protected readonly volumes = volumesLabel;
  protected readonly amount = formatAmount;
  protected readonly statuses = PAYMENT_STATUSES;
  protected readonly date = formatDate;
}
