import { Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ConfigStore } from '../../core/config.store';
import { downloadBlob, summaryFile } from '../../core/describe';
import { DocumentOpenerService } from '../document-opener.service';
import { DocumentRow } from '../document-row';

@Component({
  selector: 'app-document-action',
  imports: [RouterLink],
  host: { style: 'display: contents' },
  templateUrl: './document-action.component.html',
  styleUrl: './document-action.component.css',
})
export class DocumentActionComponent {
  readonly row = input.required<DocumentRow>();
  private readonly opener = inject(DocumentOpenerService);
  private readonly plans = inject(ConfigStore).plans;

  protected download(): void {
    const { request } = this.row();
    downloadBlob(summaryFile(request, this.plans()), `recapitulatif-${request.reference}.html`);
  }

  protected open(): void {
    const { file } = this.row();
    if (file) void this.opener.open(file);
  }
}
