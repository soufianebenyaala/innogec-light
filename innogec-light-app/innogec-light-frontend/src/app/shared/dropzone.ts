import { Component, ElementRef, computed, effect, inject, input, model, signal, viewChild } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

import { DOCUMENT_RULES, acceptOf, checkFile, fileTypeLabel } from '../core/files';
import { formatSize } from '../core/format';
import { Icon } from './icon';

/** Zone de dépôt d'un fichier : contrôle, aperçu, remplacement et retrait. L'envoi revient à la page. */
@Component({
  selector: 'app-dropzone',
  imports: [Icon],
  template: `
    <div
      class="dropzone"
      [class.is-dragging]="depth() > 0"
      (dragenter)="$event.preventDefault(); depth.set(depth() + 1)"
      (dragover)="$event.preventDefault()"
      (dragleave)="depth.set(depth() - 1)"
      (drop)="drop($event)"
    >
      <input
        #input
        class="visually-hidden"
        type="file"
        [id]="fieldId()"
        [accept]="accept"
        [attr.aria-label]="label()"
        [attr.aria-describedby]="fieldId() + '-help ' + fieldId() + '-error'"
        [attr.aria-invalid]="error() ? 'true' : null"
        (change)="pick(input)"
      />
      @if (file(); as chosen) {
        <div class="dropzone__file">
          @if (isImage()) {
            <img [src]="url()" alt="Aperçu du fichier choisi" />
          } @else {
            <span class="dropzone__file-icon"><app-icon name="file" /></span>
          }
          <div class="dropzone__text">
            <strong>{{ chosen.name }}</strong>
            <span>{{ typeLabel(chosen.type) }}, {{ size(chosen.size) }}. Prêt à être envoyé.</span>
            <button class="link-button file-preview" type="button" (click)="preview.showModal()">Aperçu</button>
          </div>
          <div class="dropzone__actions">
            <button class="link-button" type="button" (click)="input.click()">Remplacer</button>
            <button class="link-button" type="button" (click)="file.set(null); input.focus()">Retirer</button>
          </div>
        </div>
      } @else {
        <div class="dropzone__empty">
          <app-icon name="upload" />
          <p><strong>Déposez votre fichier ici</strong> ou</p>
          <label class="button button--outline" [for]="fieldId()">Parcourir mes fichiers</label>
        </div>
      }
    </div>
    <p class="help" [id]="fieldId() + '-help'">PDF, JPG, JPEG ou PNG, {{ size(maxBytes) }} maximum.</p>
    <p class="error" [id]="fieldId() + '-error'" role="alert">{{ error() }}</p>

    <dialog #preview class="dialog preview" [attr.aria-label]="'Aperçu de ' + file()?.name" (click)="$event.target === preview && preview.close()">
      <div class="preview__head">
        <h2>{{ file()?.name }}</h2>
        <button class="icon-button" type="button" aria-label="Fermer l’aperçu" (click)="preview.close()"><app-icon name="close" /></button>
      </div>
      <div class="preview__view">
        @if (isImage()) {
          <img [src]="url()" [alt]="'Aperçu de ' + file()?.name" />
        } @else if (frameUrl()) {
          <iframe [src]="frameUrl()" [title]="'Aperçu de ' + file()?.name"></iframe>
        }
      </div>
    </dialog>
  `,
})
export class Dropzone {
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
