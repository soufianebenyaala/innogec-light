import { Directive, ElementRef, effect, inject, input } from '@angular/core';

/** Rejoue l'animation CSS d'une classe quand la valeur change, sauf à l'affichage initial. */
@Directive({ selector: '[appReplay]' })
export class ReplayDirective {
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
