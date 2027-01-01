import { Component, input } from '@angular/core';

/** Jauge en forme d'arche du logo. ratio : de 0 à 1. */
@Component({
  selector: 'app-gauge',
  host: { class: 'gauge', '[style.--ratio]': 'ratio()' },
  template: `
    <svg viewBox="0 0 96 82" aria-hidden="true">
      <path d="M12 82V48a36 36 0 0 1 72 0v34" />
      <path pathLength="1" d="M12 82V48a36 36 0 0 1 72 0v34" />
    </svg>
    <strong>{{ value() }}</strong>
    <small>{{ label() }}</small>
  `,
})
export class Gauge {
  readonly ratio = input.required<number>();
  readonly value = input.required<string>();
  readonly label = input.required<string>();
}
