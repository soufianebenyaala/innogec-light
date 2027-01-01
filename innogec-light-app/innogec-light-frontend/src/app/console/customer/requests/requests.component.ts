import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ConfigStore } from '../../../core/config.store';
import { formatDate, formatDateTime } from '../../../core/format';
import { planName } from '../../../core/plans';
import { describeStatus } from '../../../core/workflow';
import { BadgeComponent } from '../../../shared/badge/badge.component';
import { EmptyStateComponent } from '../../../shared/empty-state/empty-state.component';
import { LoadStateComponent } from '../../../shared/load-state/load-state.component';
import { CustomerStore } from '../customer.store';

@Component({
  selector: 'app-customer-requests',
  imports: [BadgeComponent, EmptyStateComponent, LoadStateComponent, RouterLink],
  host: { class: 'page' },
  templateUrl: './requests.component.html',
  styleUrl: './requests.component.css',
})
export class CustomerRequestsComponent {
  protected readonly store = inject(CustomerStore);
  protected readonly plans = inject(ConfigStore).plans;
  protected readonly planName = planName;
  protected readonly describe = describeStatus;
  protected readonly date = formatDate;
  protected readonly dateTime = formatDateTime;
}
