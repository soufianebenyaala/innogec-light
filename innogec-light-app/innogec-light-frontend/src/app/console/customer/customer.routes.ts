import { Routes } from '@angular/router';

import { CustomerAreaComponent } from './customer-area/customer-area.component';
import { CustomerDashboardComponent } from './dashboard/dashboard.component';
import { CustomerDocumentsComponent } from './documents/documents.component';
import { CustomerNotificationsComponent } from './notifications/notifications.component';
import { CustomerOrdersComponent } from './orders/orders.component';
import { CustomerPaymentsComponent } from './payments/payments.component';
import { CustomerProfileComponent } from './profile/profile.component';
import { CustomerRequestDetailsComponent } from './request-details/request-details.component';
import { CustomerRequestsComponent } from './requests/requests.component';

export const customerRoutes: Routes = [
  {
    path: '',
    component: CustomerAreaComponent,
    children: [
      { path: '', title: 'Tableau de bord, Innogec Light', component: CustomerDashboardComponent },
      { path: 'demandes', title: 'Mes demandes, Innogec Light', component: CustomerRequestsComponent },
      { path: 'demandes/:reference', title: ({ params }) => `Demande ${params['reference']}, Innogec Light`, component: CustomerRequestDetailsComponent },
      { path: 'commandes', title: 'Commandes, Innogec Light', component: CustomerOrdersComponent },
      { path: 'paiements', title: 'Paiements, Innogec Light', component: CustomerPaymentsComponent },
      { path: 'documents', title: 'Documents, Innogec Light', component: CustomerDocumentsComponent },
      { path: 'notifications', title: 'Notifications, Innogec Light', component: CustomerNotificationsComponent },
      { path: 'profil', title: 'Profil, Innogec Light', component: CustomerProfileComponent },
    ],
  },
];
