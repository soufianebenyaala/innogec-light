import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ConfigStore } from '../../core/config.store';
import { GaugeComponent } from '../../shared/gauge/gauge.component';
import { IconComponent } from '../../shared/icon/icon.component';
import { CountDirective } from '../../shared/count.directive';
import { canMove, countTo } from '../../shared/motion';

const VISITS = ['Sélect.', 'J0', 'J7', 'J30', 'M3', 'M6', 'Fin'];
// Décalage de chaque participant par rapport au calendrier : tous n'avancent pas au même rythme.
const PARTICIPANTS = [1, 0, 0, -1, 0, -2, -1];
const START = 3;
const PAUSED_KEY = 'innogec-light:motion-paused';

/** Accueil : le calendrier de visites se remplit, puis suit le pointeur. Les cartes flottantes suivent. */
@Component({
  selector: 'section[appHero]',
  imports: [CountDirective, GaugeComponent, IconComponent, RouterLink],
  templateUrl: './hero.component.html',
  styleUrl: './hero.component.css',
})
export class HeroComponent {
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
