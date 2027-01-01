import { Component, computed, input } from '@angular/core';

export type Row = [string, string | null | undefined | false];

/** Liste « terme, valeur ». Les lignes sans valeur sont omises. */
@Component({
  selector: 'app-summary-list',
  templateUrl: './summary-list.component.html',
  styleUrl: './summary-list.component.css',
})
export class SummaryListComponent {
  readonly rows = input.required<Row[]>();
  readonly look = input<'summary' | 'facts'>('summary');
  protected readonly shown = computed(() => this.rows().filter(([, value]) => value));
}
