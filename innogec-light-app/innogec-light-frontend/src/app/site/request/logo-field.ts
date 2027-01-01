import { Component, ElementRef, effect, inject, input, model, output, signal, viewChild } from '@angular/core';

import { LOGO_RULES, acceptOf, checkFile } from '../../core/files';
import { Icon } from '../../shared/icon';

/** Choix du logo : la zone entière accepte un fichier, le champ natif gère le dépôt. */
@Component({
  selector: 'app-logo-field',
  imports: [Icon],
  host: { class: 'field field--wide', style: 'display: block' },
  template: `
    <label for="logo">Logo</label>
    <div class="logo-drop" [class.is-dragging]="isDragging()" (dragenter)="isDragging.set(true)" (dragleave)="isDragging.set(false)" (drop)="isDragging.set(false)">
      <app-icon name="upload" />
      <strong>Déposez votre logo ici</strong>
      <span>ou cliquez pour choisir une image</span>
      <input #input id="logo" type="file" aria-describedby="logo-help logo-error" [accept]="accept" [attr.aria-invalid]="error() ? 'true' : null" (change)="pick()" />
    </div>
    <p class="help" id="logo-help">PNG ou JPG, 2 Mo maximum. Il est joint à votre demande.</p>
    <p class="error" id="logo-error" role="alert">{{ error() }}</p>
    @if (name()) {
      <div class="logo-preview">
        @if (url()) {
          <img alt="Aperçu de votre logo" [src]="url()" />
        }
        <span id="logo-name">{{ name() }}</span>
        <button class="link-button" type="button" (click)="removed.emit(); input.focus()">Retirer le logo</button>
      </div>
    }
  `,
})
export class LogoField {
  readonly file = model.required<File | null>();
  /** Logo affiché : celui qui vient d'être choisi, ou celui du brouillon. */
  readonly name = input.required<string>();
  readonly url = input.required<string>();
  readonly removed = output();

  protected readonly accept = acceptOf(LOGO_RULES);
  protected readonly error = signal('');
  protected readonly isDragging = signal(false);
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private checkId = 0;

  constructor() {
    effect(() => {
      if (!this.file()) this.input().nativeElement.value = '';
    });
  }

  /** Un fichier refusé ne remplace pas le précédent. */
  protected async pick(): Promise<void> {
    const file = this.input().nativeElement.files?.[0];
    if (!file) return;
    const id = ++this.checkId;
    const message = await checkFile(file, LOGO_RULES);
    if (id !== this.checkId) return; // Un autre fichier a été choisi entre-temps.
    this.error.set(message);
    if (!message) this.file.set(file);
  }
}
