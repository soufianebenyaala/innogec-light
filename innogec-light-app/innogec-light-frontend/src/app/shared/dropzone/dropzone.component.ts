import { Component, ElementRef, computed, effect, inject, input, model, signal, viewChild } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

import { DOCUMENT_RULES, acceptOf, checkFile, fileTypeLabel } from '../../core/files';
import { formatSize } from '../../core/format';
import { IconComponent } from '../icon/icon.component';

/** Zone de dépôt d'un fichier : contrôle, aperçu, remplacement et retrait. L'envoi revient à la page. */
@Component({
  selector: 'app-dropzone',
  imports: [IconComponent],
  templateUrl: './dropzone.component.html',
  styleUrl: './dropzone.component.css',
})
export class DropzoneComponent {
  readonly fieldId = input.required<string>();
  readonly label = input.required<string>();
  readonly missingMessage = input('');
  /** Renvoie un message si ce fichier, pourtant valable, doit être refusé. */
  readonly refuse = input<(file: File) => string>(() => '');
  readonly file = model<File | null>(null);

  protected readonly accept = acceptOf(DOCUMENT_RULES);
  protected readonly maxBytes = DOCUMENT_RULES.maxBytes;
  protected readonly typeLabel = fileTypeLabel;
  protected readonly size = formatSize;
  protected readonly error = signal('');
  /** dragenter et dragleave se déclenchent aussi sur les enfants : on compte les entrées et les sorties. */
  protected readonly depth = signal(0);
  protected readonly url = signal('');
  protected readonly isImage = computed(() => this.file()?.type.startsWith('image/') ?? false);
  private readonly sanitizer = inject(DomSanitizer);
  /** Adresse locale créée ici même, pour un PDF déjà contrôlé. */
  protected readonly frameUrl = computed(() => (this.url() && !this.isImage() ? this.sanitizer.bypassSecurityTrustResourceUrl(this.url()) : null));
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private checkId = 0;

  constructor() {
    effect((onCleanup) => {
      const file = this.file();
      const url = file ? URL.createObjectURL(file) : '';
      this.url.set(url);
      onCleanup(() => URL.revokeObjectURL(url));
    });
  }

  /** Signale un fichier manquant. Renvoie vrai si un fichier est prêt. */
  validate(): boolean {
    if (this.file()) return true;
    this.error.update((message) => message || this.missingMessage());
    this.input().nativeElement.focus();
    return false;
  }

  protected pick(input: HTMLInputElement): void {
    const file = input.files?.[0];
    if (file) void this.choose(file);
    input.value = ''; // Permet de choisir à nouveau le même fichier.
  }

  protected drop(event: DragEvent): void {
    event.preventDefault();
    this.depth.set(0);
    const files = event.dataTransfer?.files;
    if (!files?.length) return;
    if (files.length > 1) this.error.set('Déposez un seul fichier à la fois.');
    else void this.choose(files[0]);
  }

  /** Un fichier refusé ne remplace pas celui qui était déjà accepté. */
  private async choose(file: File): Promise<void> {
    const id = ++this.checkId;
    const message = (await checkFile(file, DOCUMENT_RULES)) || this.refuse()(file);
    if (id !== this.checkId) return; // Un autre fichier a été choisi entre-temps.
    this.error.set(message);
    if (!message) this.file.set(file);
  }
}
