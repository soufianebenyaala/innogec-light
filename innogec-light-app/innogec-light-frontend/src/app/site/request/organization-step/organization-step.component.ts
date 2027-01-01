import { Component, input } from '@angular/core';

import { STRUCTURE_TYPES } from '../../../core/catalog';
import { FieldComponent } from '../../../shared/field/field.component';
import { RequestFormGroup } from '../request-form';

/** Étape 1 : organisation et contact. */
@Component({
  selector: 'section[appOrganizationStep]',
  imports: [FieldComponent],
  templateUrl: './organization-step.component.html',
  styleUrl: './organization-step.component.css',
})
export class OrganizationStepComponent {
  readonly form = input.required<RequestFormGroup>();
  protected readonly structureTypes = STRUCTURE_TYPES;
}
