import { Component, computed, input } from '@angular/core';

import { toIsoDay, formatDay } from '../../core/format';
import { ReplayDirective } from '../../shared/replay.directive';

export interface InstanceSettings {
  name: string;
  language: string;
  trialLabel: string;
  patientLabel: string;
  visitLabel: string;
  color: string;
  dateFormat: string;
  logoUrl?: string;
  visitAlerts?: boolean;
  mandatoryCriteria?: boolean;
  preBilling?: boolean;
}

const TEXTS = {
  fr: {
    trial: 'Essai', patient: 'Patient', visit: 'Visite', included: 'inclus', criteria: 'Critères d’inclusion', preBilling: 'Préfacturation',
    alert: 'dans 3 jours', defaultName: 'Votre instance',
  },
  en: {
    trial: 'Trial', patient: 'Patient', visit: 'Visit', included: 'enrolled', criteria: 'Inclusion criteria', preBilling: 'Pre-billing',
    alert: 'in 3 days', defaultName: 'Your instance',
  },
};

const SAMPLE_TRIALS = [
  { code: 'CARDIO-01', included: 18, target: 24, visitInDays: 3 },
  { code: 'ONCO-07', included: 9, target: 30, visitInDays: 8 },
  { code: 'NEURO-12', included: 14, target: 16, visitInDays: 15 },
];

/** Texte blanc ou foncé, selon ce qui contraste le mieux avec la couleur choisie. */
export function readableTextColor(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (luminance + 0.05) >= (luminance + 0.05) / 0.0605 ? '#FFFFFF' : '#1F1F29';
}

function dayIn(days: number, format: string): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const day = toIsoDay(date);
  return format === 'AAAA-MM-JJ' ? day : formatDay(day);
}

/** Aperçu illustratif d'une instance, dans la démonstration et dans la demande. Les données sont fictives. */
@Component({
  selector: 'app-instance-preview',
  imports: [ReplayDirective],
  host: {
    class: 'instance',
    style: 'display: block',
    role: 'img',
    '[style.--instance-color]': 'settings().color',
    '[style.--instance-on-color]': 'onColor()',
  },
  templateUrl: './instance-preview.component.html',
  styleUrl: './instance-preview.component.css',
})
export class InstancePreviewComponent {
  readonly settings = input.required<InstanceSettings>();
  protected readonly texts = computed(() => (this.settings().language === 'en' ? TEXTS.en : TEXTS.fr));
  protected readonly labels = computed(() => {
    const { trialLabel, patientLabel, visitLabel } = this.settings();
    return { trial: trialLabel || this.texts().trial, patient: patientLabel || this.texts().patient, visit: visitLabel || this.texts().visit };
  });
  protected readonly onColor = computed(() => readableTextColor(this.settings().color));
  protected readonly trials = computed(() =>
    SAMPLE_TRIALS.map((trial) => ({ ...trial, percent: Math.round((trial.included / trial.target) * 100), day: dayIn(trial.visitInDays, this.settings().dateFormat) })),
  );
}
