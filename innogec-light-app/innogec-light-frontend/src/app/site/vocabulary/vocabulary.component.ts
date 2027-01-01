import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { DATE_FORMATS, DEMO_WORDS, INSTANCE_COLORS } from '../../core/catalog';
import { InstanceLook, OfferStore } from '../../core/offer.store';
import { InstancePreviewComponent, InstanceSettings } from '../instance-preview/instance-preview.component';

/** Démonstration « Essayez avec vos mots ». */
@Component({
  selector: 'section[appVocabulary]',
  imports: [InstancePreviewComponent, RouterLink],
  templateUrl: './vocabulary.component.html',
  styleUrl: './vocabulary.component.css',
})
export class VocabularyComponent {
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
