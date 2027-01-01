import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ConfigStore } from '../../../core/config.store';
import { formatAmount, formatDate } from '../../../core/format';
import { planName, volumesLabel } from '../../../core/plans';
import { PAYMENT_STATUSES } from '../../../core/workflow';
import { BadgeComponent } from '../../../shared/badge/badge.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadStateComponent } from '../../../shared/load-state/load-state.component';
import { CustomerStore } from '../customer.store';

@Component({
  selector: 'app-customer-orders',
  imports: [BadgeComponent, EmptyStateComponent, LoadStateComponent, RouterLink],
  host: { class: 'page' },
  templateUrl: './orders.component.html',
  styleUrl: './orders.component.css',
})
export class CustomerOrdersComponent {
  protected readonly store = inject(CustomerStore);
  protected readonly plans = inject(ConfigStore).plans;
  protected readonly planName = planName;
  protected readonly volumes = volumesLabel;
  protected readonly amount = formatAmount;
  protected readonly statuses = PAYMENT_STATUSES;
  protected readonly date = formatDate;
}
