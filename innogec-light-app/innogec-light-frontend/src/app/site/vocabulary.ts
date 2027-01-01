import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { DATE_FORMATS, DEMO_WORDS, INSTANCE_COLORS } from '../core/catalog';
import { InstanceLook, OfferStore } from '../core/offer.store';
import { InstancePreview, InstanceSettings } from './instance-preview';

/** Démonstration « Essayez avec vos mots ». */
@Component({
  selector: 'section[appVocabulary]',
  imports: [InstancePreview, RouterLink],
  template: `
    <div class="container demo__inner">
      <div>
        <h2>Essayez avec vos mots</h2>
        <p class="section__lead">Choisissez vos termes et votre couleur, l’instance change sous vos yeux.</p>
        <div class="demo__choices">
          @for (word of words; track word.field) {
            <fieldset class="choices">
              <legend>{{ word.legend }}</legend>
              @for (option of word.options; track option) {
                <label class="choice">
                  <input type="radio" [name]="'demo-' + word.field" [value]="option" [checked]="look()[word.field] === option" (change)="choose(word.field, option)" />
                  <span>{{ option }}</span>
                </label>
              }
            </fieldset>
          }
          <fieldset class="choices">
            <legend>Votre couleur</legend>
            @for (color of colors; track color.value) {
              <label class="choice choice--color" [style.--swatch]="color.value">
                <input type="radio" name="demo-color" [value]="color.value" [checked]="look().color === color.value" (change)="choose('color', color.value)" />
                <span>{{ color.label }}</span>
              </label>
            }
          </fieldset>
        </div>
        <a class="button button--dark" routerLink="/" fragment="demande" (click)="offer.look.set(look())">Reprendre ces réglages dans ma demande</a>
      </div>
      <figure class="demo__visual">
        <app-instance-preview aria-label="Aperçu illustratif d’une instance avec les termes et la couleur choisis" [settings]="settings()" />
        <figcaption>Illustration avec données fictives.</figcaption>
      </figure>
    </div>
  `,
})
export class Vocabulary {
  protected readonly offer = inject(OfferStore);
  protected readonly words = DEMO_WORDS;
  protected readonly colors = INSTANCE_COLORS;
  protected readonly look = signal<InstanceLook>({
    trialLabel: DEMO_WORDS[0].options[0],
    patientLabel: DEMO_WORDS[1].options[0],
    visitLabel: DEMO_WORDS[2].options[0],
    color: INSTANCE_COLORS[0].value,
  });
  protected readonly settings = computed((): InstanceSettings => ({ ...this.look(), name: 'CHU Exemple', language: 'fr', visitAlerts: true, dateFormat: DATE_FORMATS[0] }));

  protected choose(field: keyof InstanceLook, value: string): void {
    this.look.update((look) => ({ ...look, [field]: value }));
  }
}
