import { HttpErrorResponse, HttpResourceRef } from '@angular/common/http';
import { Component, computed, input } from '@angular/core';

import { errorMessage } from '../core/auth';
import { EmptyState } from './empty-state';

/** Chargement ou échec d'une lecture. N'affiche rien quand les données sont là. */
@Component({
  selector: 'app-load-state',
  imports: [EmptyState],
  template: `
    @if (!resource().hasValue()) {
      @if (resource().error(); as error) {
        @if (isMissing() && missingTitle()) {
          <app-empty-state icon="search" [title]="missingTitle()" [text]="missingText()"><ng-content /></app-empty-state>
        } @else {
          <app-empty-state icon="alert" title="Chargement impossible" [text]="message(error)">
            <button class="button button--outline" type="button" (click)="resource().reload()">Réessayer</button>
          </app-empty-state>
        }
      } @else {
        <p class="muted" role="status">Chargement…</p>
      }
    }
  `,
})
export class LoadState {
  readonly resource = input.required<HttpResourceRef<unknown>>();
  readonly missingTitle = input('');
  readonly missingText = input('');
  protected readonly message = errorMessage;
  protected readonly isMissing = computed(() => {
    const error = this.resource().error();
    return error instanceof HttpErrorResponse && error.status === 404;
  });
}
