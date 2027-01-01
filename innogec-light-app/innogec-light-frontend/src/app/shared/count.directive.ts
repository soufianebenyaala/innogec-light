import { Directive, ElementRef, effect, inject, input } from '@angular/core';

import { countTo } from './motion';

/** Affiche un nombre qui défile à chaque changement : <strong [appCount]="12"></strong> */
@Directive({ selector: '[appCount]' })
export class CountDirective {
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
