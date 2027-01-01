import { Component, input } from '@angular/core';

/** Jauge en forme d'arche du logo. ratio : de 0 à 1. */
@Component({
  selector: 'app-gauge',
  host: { class: 'gauge', '[style.--ratio]': 'ratio()' },
  templateUrl: './gauge.component.html',
  styleUrl: './gauge.component.css',
})
export class GaugeComponent {
  readonly ratio = input.required<number>();
  readonly value = input.required<string>();
  readonly label = input.required<string>();
}
