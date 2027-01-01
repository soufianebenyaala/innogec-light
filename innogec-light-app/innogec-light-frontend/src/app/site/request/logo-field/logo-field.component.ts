import { Component, ElementRef, effect, input, model, output, signal, viewChild } from '@angular/core';

import { LOGO_RULES, acceptOf, checkFile } from '../../../core/files';
import { IconComponent } from '../../../shared/icon/icon.component';

/** Choix du logo : la zone entière accepte un fichier, le champ natif gère le dépôt. */
@Component({
  selector: 'app-logo-field',
  imports: [IconComponent],
  host: { class: 'field field--wide', style: 'display: block' },
  templateUrl: './logo-field.component.html',
  styleUrl: './logo-field.component.css',
})
export class LogoFieldComponent {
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
