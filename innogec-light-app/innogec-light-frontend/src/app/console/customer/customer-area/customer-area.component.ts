import { Component, inject } from '@angular/core';

import { MenuItem, ShellComponent } from '../../shell/shell.component';
import { CustomerStore } from '../customer.store';

const MENU: MenuItem[] = [
  { label: 'Tableau de bord', icon: 'home', path: '/espace' },
  { label: 'Mes demandes', icon: 'requests', path: '/espace/demandes' },
  { label: 'Commandes', icon: 'orders', path: '/espace/commandes' },
  { label: 'Paiements', icon: 'card', path: '/espace/paiements' },
  { label: 'Documents', icon: 'file', path: '/espace/documents' },
  { label: 'Notifications', icon: 'bell', path: '/espace/notifications', hasCount: true },
  { label: 'Profil', icon: 'user', path: '/espace/profil' },
];

@Component({
  selector: 'app-customer-area',
  imports: [ShellComponent],
  providers: [CustomerStore],
  templateUrl: './customer-area.component.html',
  styleUrl: './customer-area.component.css',
})
export class CustomerAreaComponent {
  protected readonly store = inject(CustomerStore);
  protected readonly menu = MENU;
}
