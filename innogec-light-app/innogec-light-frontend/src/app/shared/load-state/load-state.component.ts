import { HttpErrorResponse, HttpResourceRef } from '@angular/common/http';
import { Component, computed, input } from '@angular/core';

import { errorMessage } from '../../core/error-message';
import { EmptyStateComponent } from '../empty-state/empty-state.component';

/** Chargement ou échec d'une lecture. N'affiche rien quand les données sont là. */
@Component({
  selector: 'app-load-state',
  imports: [EmptyStateComponent],
  templateUrl: './load-state.component.html',
  styleUrl: './load-state.component.css',
})
export class LoadStateComponent {
  readonly resource = input.required<HttpResourceRef<unknown>>();
  readonly missingTitle = input('');
  readonly missingText = input('');
  protected readonly message = errorMessage;
  protected readonly isMissing = computed(() => {
    const error = this.resource().error();
    return error instanceof HttpErrorResponse && error.status === 404;
  });
}
