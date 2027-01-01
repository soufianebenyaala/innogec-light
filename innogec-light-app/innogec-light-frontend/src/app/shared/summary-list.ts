import { Component, computed, input } from '@angular/core';

export type Row = [string, string | null | undefined | false];

/** Liste « terme, valeur ». Les lignes sans valeur sont omises. */
@Component({
  selector: 'app-summary-list',
  template: `
    <dl [class]="look()">
      @for (row of shown(); track row[0]) {
        <div>
          <dt>{{ row[0] }}</dt>
          <dd>{{ row[1] }}</dd>
        </div>
      }
    </dl>
  `,
})
export class SummaryList {
  readonly rows = input.required<Row[]>();
  readonly look = input<'summary' | 'facts'>('summary');
  protected readonly shown = computed(() => this.rows().filter(([, value]) => value));
}
