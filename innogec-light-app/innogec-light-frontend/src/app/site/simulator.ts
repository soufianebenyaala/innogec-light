import { Component, computed, inject, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SIMULATOR } from '../core/catalog';
import { ConfigStore } from '../core/config.store';
import { plural } from '../core/format';
import { Volumes } from '../core/models';
import { OfferStore } from '../core/offer.store';
import { PRICE_PENDING_NOTE, isPricePending, priceLabel, volumesLabel } from '../core/plans';
import { Count, Replay } from '../shared/motion';
import { VolumeInput } from './volume-input';

const ratioOf = (value: number) => (Math.min(value, SIMULATOR.sliderMax) - SIMULATOR.min) / (SIMULATOR.sliderMax - SIMULATOR.min);

@Component({
  selector: 'section[appSimulator]',
  imports: [Count, Replay, RouterLink, VolumeInput],
  template: `
    <div class="container">
      <h2>Simulez votre offre</h2>
      <p class="section__lead">Le plan conseillé est le premier qui couvre à la fois vos essais et vos utilisateurs.</p>
      <div class="simulator">
        <div class="simulator__inputs">
          @for (volume of volumes(); track volume.name) {
            <div class="volume" role="group" [attr.aria-labelledby]="volume.name + '-label'">
              <div class="volume__head">
                <label [id]="volume.name + '-label'" [for]="volume.name + '-number'">{{ volume.label }}</label>
                <input type="number" [id]="volume.name + '-number'" [appVolume]="volume.name" />
              </div>
              <input
                #range
                type="range"
                step="1"
                [id]="volume.name + '-range'"
                [min]="limits.min"
                [max]="limits.sliderMax"
                [value]="volume.value"
                [attr.aria-label]="volume.label + ', curseur'"
                [style.--fill]="volume.ratio * 100 + '%'"
                (input)="offer.setVolume(volume.name, range.value)"
              />
              <div class="volume__marks" aria-hidden="true">
                @for (mark of volume.marks; track mark.value) {
                  <span [style.--position]="mark.position">{{ mark.value }}</span>
                }
                <span class="volume__bubble" [style.--value]="volume.ratio" [appCount]="volume.value" [countDuration]="300"></span>
              </div>
            </div>
          }
        </div>
        <div class="scale" aria-hidden="true">
          <div class="scale__zones">
            @for (plan of plans(); track plan.id) {
              <div class="scale__zone" [class.is-active]="offer.plan().id === plan.id">
                <strong>{{ plan.name }}</strong>
                <small>{{ plan.maxTrials === null ? 'au-delà' : 'jusqu’à ' + plan.maxTrials }}</small>
              </div>
            }
            @for (volume of volumes(); track volume.name) {
              <span class="scale__marker scale__marker--{{ volume.name }}" [style.--at]="volume.at + '%'">{{ volume.text }}</span>
            }
          </div>
        </div>
        <div class="result" id="result" [appReplay]="level()" [replayClass]="direction()">
          <div aria-live="polite">
            <p class="result__label">Plan conseillé</p>
            <p class="result__plan" id="result-plan" [appReplay]="offer.plan().id">{{ offer.plan().name }}</p>
            <div class="result__levels" aria-hidden="true">
              @for (plan of plans(); track plan.id) {
                <span [class.is-on]="$index <= level()"></span>
              }
            </div>
            <p id="result-reason">{{ offer.reason() }}</p>
            <dl>
              <div>
                <dt>Vos volumes</dt>
                <dd id="result-volumes">{{ volumesText() }}</dd>
              </div>
              <div>
                <dt>Tarif</dt>
                <dd>
                  <span id="result-price" [appReplay]="offer.plan().id">{{ price() }}</span>&ngsp;
                  @if (isPending()) {
                    <small>{{ pendingNote }}</small>
                  }
                </dd>
              </div>
            </dl>
          </div>
          <a class="button button--dark" routerLink="/" fragment="demande" (click)="offer.setVolumes({})">Continuer ma demande</a>
        </div>
      </div>
    </div>
  `,
})
export class Simulator {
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
