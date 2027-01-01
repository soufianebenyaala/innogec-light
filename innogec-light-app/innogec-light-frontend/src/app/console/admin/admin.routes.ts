import { Routes } from '@angular/router';

import { AdminAreaComponent } from './admin-area/admin-area.component';
import { AdminDashboardComponent } from './dashboard/dashboard.component';
import { AdminMessagesComponent } from './messages/messages.component';
import { AdminRequestDetailsComponent } from './request-details/request-details.component';
import { AdminRequestsComponent } from './requests/requests.component';

export const adminRoutes: Routes = [
  {
    path: '',
    component: AdminAreaComponent,
    children: [
      { path: '', title: 'Administration, Innogec Light', component: AdminDashboardComponent },
      { path: 'demandes', title: 'Demandes, administration Innogec Light', component: AdminRequestsComponent },
      { path: 'demandes/:reference', title: ({ params }) => `Demande ${params['reference']}, administration Innogec Light`, component: AdminRequestDetailsComponent },
      { path: 'messages', title: 'Messages, administration Innogec Light', component: AdminMessagesComponent },
    ],
  },
];
