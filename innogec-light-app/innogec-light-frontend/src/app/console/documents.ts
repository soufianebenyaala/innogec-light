import { Component, Injectable, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Api } from '../core/api';
import { errorMessage } from '../core/auth';
import { ConfigStore } from '../core/config.store';
import { downloadBlob, summaryFile } from '../core/describe';
import { formatDate } from '../core/format';
import { DocumentType, StoredDocument, SubscriptionRequest } from '../core/models';
import { DOCUMENT_STATUSES, StatusLook } from '../core/workflow';
import { Badge } from '../shared/badge';
import { Icon } from '../shared/icon';
import { Toasts } from '../shared/toasts';

const TYPES: Record<DocumentType | 'SUMMARY' | 'INSTRUCTIONS', string> = {
  PAYMENT_PROOF: 'Justificatif de paiement',
  ADDITIONAL: 'Document complémentaire',
  LOGO: 'Logo de l’instance',
  SUMMARY: 'Récapitulatif de la demande',
  INSTRUCTIONS: 'Document administratif',
};

export interface DocumentRow {
  id: string;
  name: string;
  type: string;
  at: string;
  status: StatusLook;
  request: SubscriptionRequest;
  action: 'open' | 'download' | 'instructions';
  /** Absent pour un document généré à partir de la demande. */
  file?: StoredDocument;
}

export const toRow = (file: StoredDocument, request: SubscriptionRequest): DocumentRow => ({
  id: file.id,
  name: file.name,
  type: TYPES[file.type],
  at: file.at,
  status: DOCUMENT_STATUSES[file.type === 'LOGO' ? 'AVAILABLE' : file.status],
  request,
  action: 'open',
  file,
});

/** Fichiers envoyés, récapitulatif et instructions de paiement, du plus récent au plus ancien. */
export function documentsOf(request: SubscriptionRequest): DocumentRow[] {
  const generated = { request, status: DOCUMENT_STATUSES.AVAILABLE };
  const rows = request.documents.map((file) => toRow(file, request));
  if (request.submittedAt) {
    rows.push({ ...generated, id: `summary-${request.reference}`, name: `Récapitulatif ${request.reference}`, type: TYPES.SUMMARY, at: request.submittedAt, action: 'download' });
  }
  const { requestedAt, reference } = request.payment;
  if (requestedAt) {
    rows.push({ ...generated, id: `instructions-${request.reference}`, name: `Instructions de paiement ${reference}`, type: TYPES.INSTRUCTIONS, at: requestedAt, action: 'instructions' });
  }
  return rows.sort((a, b) => b.at.localeCompare(a.at));
}

@Injectable({ providedIn: 'root' })
export class DocumentOpener {
  private readonly api = inject(Api);
  private readonly toasts = inject(Toasts);

  async open(file: StoredDocument): Promise<void> {
    if (file.sample) {
      this.toasts.show('Document fictif : aucun fichier à ouvrir.', 'danger');
      return;
    }
    // L'onglet est ouvert tout de suite : après une attente, le navigateur le bloquerait.
    const tab = window.open('', '_blank');
    try {
      const blob = await this.api.file(file);
      const url = URL.createObjectURL(blob);
      if (tab) tab.location.href = url;
      else downloadBlob(blob, file.name);
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      tab?.close();
      this.toasts.show(errorMessage(error), 'danger');
    }
  }
}

@Component({
  selector: 'app-document-action',
  imports: [RouterLink],
  host: { style: 'display: contents' },
  template: `
    @switch (row().action) {
      @case ('instructions') {
        <a class="text-link" routerLink="/espace/paiements" [queryParams]="{ ref: row().request.reference }">Consulter</a>
      }
      @case ('download') {
        <button class="link-button" type="button" [attr.aria-label]="'Télécharger ' + row().name" (click)="download()">Télécharger</button>
      }
      @case ('open') {
        <button class="link-button" type="button" [attr.aria-label]="'Ouvrir ' + row().name" (click)="open()">Ouvrir</button>
      }
    }
  `,
})
export class DocumentAction {
  readonly row = input.required<DocumentRow>();
  private readonly opener = inject(DocumentOpener);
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

@Component({
  selector: 'app-document-list',
  imports: [Badge, DocumentAction, Icon],
  template: `
    @if (rows().length) {
      <ul class="document-list">
        @for (row of rows(); track row.id) {
          <li>
            <app-icon name="file" />
            <div>
              <strong>{{ row.name }}</strong>
              <span>{{ row.type }}, {{ date(row.at) }}</span>
            </div>
            <app-badge [status]="row.status" />
            <app-document-action [row]="row" />
          </li>
        }
      </ul>
    } @else {
      <p class="muted">Aucun document pour le moment.</p>
    }
  `,
})
export class DocumentList {
  readonly request = input.required<SubscriptionRequest>();
  /** Les instructions de paiement ne s'ouvrent que dans l'espace client. */
  readonly withInstructions = input(true);
  protected readonly rows = computed(() => documentsOf(this.request()).filter(({ action }) => this.withInstructions() || action !== 'instructions'));
  protected readonly date = formatDate;
}
