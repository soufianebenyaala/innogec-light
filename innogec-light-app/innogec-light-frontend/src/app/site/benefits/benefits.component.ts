import { Component } from '@angular/core';

import { IconComponent } from '../../shared/icon/icon.component';

/** Avantages de l'offre. */
@Component({
  selector: 'section[appBenefits]',
  imports: [IconComponent],
  templateUrl: './benefits.component.html',
  styleUrl: './benefits.component.css',
})
export class BenefitsComponent {}
