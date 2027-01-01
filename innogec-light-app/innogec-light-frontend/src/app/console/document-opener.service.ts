import { Injectable, inject } from '@angular/core';

import { DocumentService } from '../core/services/document.service';
import { errorMessage } from '../core/error-message';
import { downloadBlob } from '../core/describe';
import { StoredDocument } from '../core/models';
import { ToastService } from '../shared/toast.service';

/** Ouvre un fichier dans un nouvel onglet. */
@Injectable({ providedIn: 'root' })
export class DocumentOpenerService {
  private readonly documents = inject(DocumentService);
  private readonly toasts = inject(ToastService);

  async open(file: StoredDocument): Promise<void> {
    if (file.sample) {
      this.toasts.show('Document fictif : aucun fichier à ouvrir.', 'danger');
      return;
    }
    // L'onglet est ouvert tout de suite : après une attente, le navigateur le bloquerait.
    const tab = window.open('', '_blank');
    try {
      const blob = await this.documents.download(file);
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
