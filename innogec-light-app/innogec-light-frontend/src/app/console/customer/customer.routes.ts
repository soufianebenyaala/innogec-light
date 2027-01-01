import { Routes } from '@angular/router';

import { CustomerArea } from './customer-area';
import { CustomerDashboard } from './dashboard';
import { CustomerDocuments } from './documents';
import { CustomerNotifications } from './notifications';
import { CustomerOrders } from './orders';
import { CustomerPayments } from './payments';
import { CustomerProfile } from './profile';
import { CustomerRequestDetails } from './request-details';
import { CustomerRequests } from './requests';

export const customerRoutes: Routes = [
  {
    path: '',
    component: CustomerArea,
    children: [
      { path: '', title: 'Tableau de bord, Innogec Light', component: CustomerDashboard },
      { path: 'demandes', title: 'Mes demandes, Innogec Light', component: CustomerRequests },
      { path: 'demandes/:reference', title: ({ params }) => `Demande ${params['reference']}, Innogec Light`, component: CustomerRequestDetails },
      { path: 'commandes', title: 'Commandes, Innogec Light', component: CustomerOrders },
      { path: 'paiements', title: 'Paiements, Innogec Light', component: CustomerPayments },
      { path: 'documents', title: 'Documents, Innogec Light', component: CustomerDocuments },
      { path: 'notifications', title: 'Notifications, Innogec Light', component: CustomerNotifications },
      { path: 'profil', title: 'Profil, Innogec Light', component: CustomerProfile },
    ],
  },
];
