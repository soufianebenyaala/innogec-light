import { Injectable, computed, effect, inject, signal } from '@angular/core';

import { StoredDocument } from '../../core/models';
import { DocumentService } from '../../core/services/document.service';

/** Logo de la demande : un fichier choisi ici, ou celui déjà enregistré avec le brouillon. */
@Injectable()
export class LogoStore {
  readonly file = signal<File | null>(null);
  /** Logo déjà enregistré avec le brouillon. */
  private readonly saved = signal<{ name: string; url: string } | null>(null);
  private readonly fileUrl = signal('');
  /** Un logo choisi avant de partir chez Google ne peut pas être gardé. */
  readonly isLost = signal(false);
  readonly isSaved = computed(() => this.saved() !== null);
  readonly name = computed(() => this.file()?.name ?? this.saved()?.name ?? '');
  readonly url = computed(() => (this.file() ? this.fileUrl() : (this.saved()?.url ?? '')));
  private readonly documentService = inject(DocumentService);

  constructor() {
    effect((onCleanup) => {
      const file = this.file();
      const url = file ? URL.createObjectURL(file) : '';
      this.fileUrl.set(url);
      onCleanup(() => URL.revokeObjectURL(url));
    });
    effect((onCleanup) => {
      const url = this.saved()?.url;
      onCleanup(() => url && URL.revokeObjectURL(url));
    });
  }

  async open(logo: StoredDocument): Promise<void> {
    const url = URL.createObjectURL(await this.documentService.download(logo));
    this.saved.set({ name: logo.name, url });
  }

  remove(): void {
    this.file.set(null);
    this.saved.set(null);
  }
}
