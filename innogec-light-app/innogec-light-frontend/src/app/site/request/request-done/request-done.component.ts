import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { IconComponent } from '../../../shared/icon/icon.component';

export interface RequestResult {
  reference: string;
  title: string;
  text: string;
}

/** Confirmation affichée après l’envoi ou l’enregistrement. */
@Component({
  selector: 'div[appRequestDone]',
  imports: [IconComponent, RouterLink],
  templateUrl: './request-done.component.html',
  styleUrl: './request-done.component.css',
})
export class RequestDoneComponent {
  readonly result = input.required<RequestResult>();
  readonly restarted = output();
}
