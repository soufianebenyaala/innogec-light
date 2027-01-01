import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ConfigStore } from '../core/config.store';
import { Gauge } from '../shared/gauge';
import { Icon } from '../shared/icon';
import { Count, canMove, countTo } from '../shared/motion';

const VISITS = ['Sélect.', 'J0', 'J7', 'J30', 'M3', 'M6', 'Fin'];
// Décalage de chaque participant par rapport au calendrier : tous n'avancent pas au même rythme.
const PARTICIPANTS = [1, 0, 0, -1, 0, -2, -1];
const START = 3;
const PAUSED_KEY = 'innogec-light:motion-paused';

/** Accueil : le calendrier de visites se remplit, puis suit le pointeur. Les cartes flottantes suivent. */
@Component({
  selector: 'section[appHero]',
  imports: [Count, Gauge, Icon, RouterLink],
  template: `
    <div class="hero__backdrop" aria-hidden="true">
      <span class="blob blob--one ambient"></span>
      <span class="blob blob--two ambient"></span>
      <svg class="arches layer" viewBox="0 0 960 960">
        <path class="arches__one" pathLength="1" d="M120 680V360a240 240 0 0 1 480 0v320"/>
        <path class="arches__two" pathLength="1" d="M360 280v320a240 240 0 0 0 480 0V280"/>
        <path class="arches__light" pathLength="1" d="M120 680V360a240 240 0 0 1 480 0v320"/>
        <path class="arches__light arches__light--two" pathLength="1" d="M360 280v320a240 240 0 0 0 480 0V280"/>
      </svg>
    </div>
    <div class="container hero__inner">
      <div class="hero__text">
        <p class="hero__origin"><span class="status-dot"></span>Une solution Innosoft</p>
        <h1>Votre instance Innogec, prête en 24&nbsp;heures<a class="footnote" routerLink="/" fragment="note-delai" aria-label="Voir la note sur le délai">*</a></h1>
        <p class="hero__lead">Innogec Light, c’est la solution Innogec et ses fonctionnalités, dans une offre plus simple et plus abordable pour les petites structures de recherche clinique. Gérez vos essais cliniques sur votre propre espace, dimensionné selon vos études et vos équipes, et adapté à votre vocabulaire.</p>
        <div class="actions">
          <a class="button button--primary" routerLink="/" fragment="tarifs">Découvrir nos plans <app-icon name="chevron" /></a>
          <a class="button button--outline" routerLink="/" fragment="demande">Commencer</a>
        </div>
        <ul class="hero__stats">
          <li><strong [appCount]="plans().length" [countDuration]="1200"></strong> plans selon vos volumes</li>
          @if (proTrials(); as trials) {
            <li><strong [appCount]="trials" [countDuration]="1200"></strong> essais possibles avec le plan Pro</li>
          }
          <li><strong [appCount]="8" [countDuration]="1200"></strong> étapes, du choix au démarrage</li>
        </ul>
        <p class="hero__note" id="note-delai">* Délai indicatif après validation de l’offre par un commercial.</p>
      </div>
      <figure class="stage">
        <div class="stage__scene" aria-hidden="true">
          <div class="app layer">
            <div class="app__bar"><i></i><i></i><i></i><span>Suivi des visites</span></div>
            <div class="app__body" id="schedule">
              <div class="schedule__head">
                <strong>CARDIO-01</strong>
                <span class="schedule__count">{{ state().done }} visites sur {{ total }}</span>
              </div>
              <div #grid class="schedule__grid" (pointermove)="follow($event, grid)">
                <span></span>
                @for (visit of visits; track visit) {
                  <span class="schedule__label schedule__column" [class.is-now]="$index === column()">{{ visit }}</span>
                }
                @for (row of state().rows; track row.name) {
                  <span class="schedule__label">{{ row.name }}</span>
                  @for (visit of visits; track visit) {
                    <span class="visit" [class.is-done]="$index < row.reached" [class.is-now]="$index === row.reached"></span>
                  }
                }
              </div>
            </div>
          </div>
          <div class="float-card float-card--ring layer"><div class="ambient" id="visit-ring"><app-gauge [ratio]="state().percent / 100" [value]="shownPercent() + ' %'" label="visites faites" /></div></div>
          <div class="float-card float-card--next layer"><div class="ambient" id="next-visit">
              <span class="next-visit__icon"><app-icon name="clock" /></span>
              <div><small>Prochaine visite</small><strong>{{ state().next }}</strong></div>
            </div></div>
        </div>
        <figcaption>
          <span>Illustration interactive avec données fictives.</span>
          @if (canMove) {
            <button class="motion-toggle" type="button" (click)="isPaused.set(!isPaused())">{{ isPaused() ? 'Relancer l’animation' : 'Arrêter l’animation' }}</button>
          }
        </figcaption>
      </figure>
    </div>
  `,
})
export class Hero {
  protected readonly plans = inject(ConfigStore).plans;
  protected readonly proTrials = computed(() => this.plans().find(({ id }) => id === 'pro')?.maxTrials);
  protected readonly visits = VISITS;
  protected readonly total = PARTICIPANTS.length * VISITS.length;
  protected readonly canMove = canMove();

  /** Étape du calendrier affichée. */
  protected readonly column = signal(this.canMove ? 0 : START);
  protected readonly state = computed(() => {
    const last = VISITS.length - 1;
    const rows = PARTICIPANTS.map((offset, index) => ({ name: `P-0${index + 1}`, reached: Math.min(Math.max(this.column() + offset, 0), last) }));
    const done = rows.reduce((sum, { reached }) => sum + reached, 0);
    const next = rows.find(({ reached }) => reached < last);
    return {
      rows,
      done,
      percent: Math.round((done / this.total) * 100),
      next: next ? `${next.name}, ${VISITS[next.reached + 1]}` : 'Calendrier terminé',
    };
  });
  protected readonly shownPercent = signal(0);
  protected readonly isPaused = signal(sessionStorage.getItem(PAUSED_KEY) === 'true');
  private isGuided = false; // Le visiteur a pris la main.

  constructor() {
    const timers = this.canMove
      ? Array.from({ length: START }, (_, index) => setTimeout(() => !this.isGuided && this.column.set(index + 1), 950 + index * 450))
      : [];
    let shown = 0;
    effect((onCleanup) => {
      onCleanup(
        countTo(shown, this.state().percent, 500, (value) => {
          shown = value;
          this.shownPercent.set(value);
        }),
      );
    });
    effect(() => {
      document.documentElement.classList.toggle('is-paused', this.isPaused());
      sessionStorage.setItem(PAUSED_KEY, String(this.isPaused()));
    });
    inject(DestroyRef).onDestroy(() => {
      timers.forEach(clearTimeout);
      document.documentElement.classList.remove('is-paused');
    });
  }

  protected follow(event: PointerEvent, grid: HTMLElement): void {
    this.isGuided = true;
    const box = grid.children[1].getBoundingClientRect(); // Premier en-tête de colonne.
    const column = Math.floor((event.clientX - box.left) / box.width);
    if (column >= 0 && column < VISITS.length) this.column.set(column);
  }
}
