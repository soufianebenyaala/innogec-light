import { Component, input } from '@angular/core';

import { InstancePreviewComponent, InstanceSettings } from '../../instance-preview/instance-preview.component';

/** Aperçu de l’instance selon les réglages de la demande. */
@Component({
  selector: 'div[appRequestPreview]',
  imports: [InstancePreviewComponent],
  templateUrl: './request-preview.component.html',
  styleUrl: './request-preview.component.css',
})
export class RequestPreviewComponent {
  readonly settings = input.required<InstanceSettings>();
}
