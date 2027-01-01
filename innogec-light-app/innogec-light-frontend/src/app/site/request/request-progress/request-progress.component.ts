import { Component, input, output } from '@angular/core';

/** Barre d’avancement de la demande. Une étape déjà atteinte peut être rouverte. */
@Component({
  selector: 'ol[appRequestProgress]',
  templateUrl: './request-progress.component.html',
  styleUrl: './request-progress.component.css',
})
export class RequestProgressComponent {
  readonly labels = input.required<string[]>();
  /** Étape affichée. */
  readonly position = input.required<number>();
  /** Dernière étape que l'on peut ouvrir. */
  readonly furthest = input.required<number>();
  readonly isDone = input(false);
  readonly opened = output<number>();
}
