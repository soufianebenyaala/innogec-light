import { Component } from '@angular/core';
import { Routes } from '@angular/router';

import { MenuItem, Shell } from '../shell';
import { AdminDashboard } from './dashboard';
import { AdminMessages } from './messages';
import { AdminRequestDetails } from './request-details';
import { AdminRequests } from './requests';

const MENU: MenuItem[] = [
  { label: 'Tableau de bord', icon: 'home', path: '/administration' },
  { label: 'Demandes', icon: 'requests', path: '/administration/demandes' },
  { label: 'Messages', icon: 'message', path: '/administration/messages' },
];

@Component({
  selector: 'app-admin-area',
  imports: [Shell],
  template: `<app-shell space="Administration" [menu]="menu" />`,
})
class AdminArea {
  protected readonly menu = MENU;
}

export const adminRoutes: Routes = [
  {
    path: '',
    component: AdminArea,
    children: [
      { path: '', title: 'Administration, Innogec Light', component: AdminDashboard },
      { path: 'demandes', title: 'Demandes, administration Innogec Light', component: AdminRequests },
      { path: 'demandes/:reference', title: ({ params }) => `Demande ${params['reference']}, administration Innogec Light`, component: AdminRequestDetails },
      { path: 'messages', title: 'Messages, administration Innogec Light', component: AdminMessages },
    ],
  },
];
