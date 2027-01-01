import { Component } from '@angular/core';

import { MenuItem, ShellComponent } from '../../shell/shell.component';

const MENU: MenuItem[] = [
  { label: 'Tableau de bord', icon: 'home', path: '/administration' },
  { label: 'Demandes', icon: 'requests', path: '/administration/demandes' },
  { label: 'Messages', icon: 'message', path: '/administration/messages' },
];

@Component({
  selector: 'app-admin-area',
  imports: [ShellComponent],
  templateUrl: './admin-area.component.html',
  styleUrl: './admin-area.component.css',
})
export class AdminAreaComponent {
  protected readonly menu = MENU;
}
