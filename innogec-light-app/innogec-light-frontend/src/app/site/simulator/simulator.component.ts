import { Component, computed, inject, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SIMULATOR } from '../../core/catalog';
import { ConfigStore } from '../../core/config.store';
import { plural } from '../../core/format';
import { Volumes } from '../../core/models';
import { OfferStore } from '../../core/offer.store';
import { PRICE_PENDING_NOTE, isPricePending, priceLabel, volumesLabel } from '../../core/plans';
import { CountDirective } from '../../shared/count.directive';
import { ReplayDirective } from '../../shared/replay.directive';
import { VolumeInputDirective } from '../volume-input.directive';

const ratioOf = (value: number) => (Math.min(value, SIMULATOR.sliderMax) - SIMULATOR.min) / (SIMULATOR.sliderMax - SIMULATOR.min);

@Component({
  selector: 'section[appSimulator]',
  imports: [CountDirective, ReplayDirective, RouterLink, VolumeInputDirective],
  templateUrl: './simulator.component.html',
  styleUrl: './simulator.component.css',
})
export class SimulatorComponent {
  protected readonly offer = inject(OfferStore);
  protected readonly plans = inject(ConfigStore).plans;
  protected readonly limits = SIMULATOR;
  protected readonly pendingNote = PRICE_PENDING_NOTE;
  protected readonly price = computed(() => priceLabel(this.offer.plan()));
  protected readonly isPending = computed(() => isPricePending(this.offer.plan()));
  protected readonly volumesText = computed(() => volumesLabel(this.offer.volumes()));
  protected readonly level = computed(() => this.plans().indexOf(this.offer.plan()));
  /** Animation du résultat, selon que le plan monte ou descend. */
  protected readonly direction = linkedSignal<number, string>({
    source: this.level,
    computation: (level, previous) => (previous && level < previous.source ? 'is-falling' : 'is-rising'),
  });
  protected readonly volumes = computed(() => {
    const { trials, users } = this.offer.volumes();
    return [this.describe('trials', 'Essais cliniques', trials, plural(trials, 'essai')), this.describe('users', 'Utilisateurs', users, plural(users, 'utilisateur'))];
  });

  private describe(name: keyof Volumes, label: string, value: number, text: string) {
    const limits = this.plans().map((plan) => (name === 'trials' ? plan.maxTrials : plan.maxUsers));
    const marks = limits.filter((limit) => limit !== null).map((limit) => ({ value: limit, position: ratioOf(limit) }));
    return { name, label, value, text, marks, ratio: ratioOf(value), at: positionOf(value, limits) };
  }
}

/** Position d'un volume sur l'échelle commune, en pourcentage : chaque plan occupe la même largeur. */
export function positionOf(value: number, limits: (number | null)[]): number {
  const zone = limits.findIndex((limit) => limit === null || value <= limit);
  const index = zone === -1 ? limits.length - 1 : zone;
  const from = index === 0 ? 0 : (limits[index - 1] ?? 0);
  const to = limits[index] ?? SIMULATOR.sliderMax;
  const inside = Math.min((value - from) / (to - from), 1);
  return ((index + 0.12 + inside * 0.76) / limits.length) * 100;
}
