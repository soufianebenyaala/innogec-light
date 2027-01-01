import { Component, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';

import { FieldComponent } from '../../../shared/field/field.component';
import { RequestFormGroup } from '../request-form';

/** Étape 4 : message et accord. */
@Component({
  selector: 'section[appFinalStep]',
  imports: [FieldComponent, ReactiveFormsModule],
  templateUrl: './final-step.component.html',
  styleUrl: './final-step.component.css',
})
export class FinalStepComponent {
  readonly form = input.required<RequestFormGroup>();
  readonly consentError = input('');
}
