import { Directive, ElementRef, effect, inject, input } from '@angular/core';

/** Outils de mouvement. Sans effet si le système demande moins d'animations. */
export const canMove = () => window.matchMedia('(prefers-reduced-motion: no-preference)').matches;

const easeOut = (progress: number) => 1 - (1 - progress) ** 3;

/** Fait défiler un nombre jusqu'à sa nouvelle valeur. Renvoie de quoi arrêter. */
export function countTo(from: number, to: number, duration: number, show: (value: number) => void): () => void {
  if (!canMove() || from === to) {
    show(to);
    return () => undefined;
  }
  let frame = 0;
  let start: number | null = null;
  const step = (time: number) => {
    start ??= time;
    const progress = Math.min((time - start) / duration, 1);
    show(Math.round(from + (to - from) * easeOut(progress)));
    if (progress < 1) frame = requestAnimationFrame(step);
  };
  show(from);
  frame = requestAnimationFrame(step);
  return () => cancelAnimationFrame(frame);
}

/** Affiche un nombre qui défile à chaque changement : <strong [appCount]="12"></strong> */
@Directive({ selector: '[appCount]' })
export class Count {
  readonly appCount = input.required<number>();
  readonly countDuration = input(700);
  readonly countSuffix = input('');

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let shown = 0;
    effect((onCleanup) => {
      onCleanup(
        countTo(shown, this.appCount(), this.countDuration(), (value) => {
          shown = value;
          element.textContent = `${value}${this.countSuffix()}`;
        }),
      );
    });
  }
}

/** Rejoue l'animation CSS d'une classe quand la valeur change, sauf à l'affichage initial. */
@Directive({ selector: '[appReplay]' })
export class Replay {
  readonly appReplay = input.required<unknown>();
  readonly replayClass = input('is-new');

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let previous: unknown;
    let isFirst = true;
    effect(() => {
      const value = this.appReplay();
      if (!isFirst && value !== previous) {
        element.classList.remove(this.replayClass());
        void element.offsetWidth; // Force le navigateur à repartir du début.
        element.classList.add(this.replayClass());
      }
      isFirst = false;
      previous = value;
    });
  }
}
