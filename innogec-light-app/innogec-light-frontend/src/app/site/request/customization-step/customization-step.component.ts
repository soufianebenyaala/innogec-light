import { Component, inject, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';

import { BEHAVIORS, DATE_FORMATS, PRE_BILLING } from '../../../core/catalog';
import { FieldComponent } from '../../../shared/field/field.component';
import { InstanceSettings } from '../../instance-preview/instance-preview.component';
import { LogoFieldComponent } from '../logo-field/logo-field.component';
import { LogoStore } from '../logo.store';
import { OptionCheckComponent } from '../option-check/option-check.component';
import { RequestFormGroup, RequestValues } from '../request-form';
import { RequestPreviewComponent } from '../request-preview/request-preview.component';

/** Étape 3 : termes, options et affichage de l’instance. */
@Component({
  selector: 'section[appCustomizationStep]',
  imports: [FieldComponent, LogoFieldComponent, OptionCheckComponent, ReactiveFormsModule, RequestPreviewComponent],
  templateUrl: './customization-step.component.html',
  styleUrl: './customization-step.component.css',
})
export class CustomizationStepComponent {
  readonly form = input.required<RequestFormGroup>();
  /** Saisie en cours : elle suit chaque changement du formulaire. */
  readonly values = input.required<RequestValues>();
  readonly settings = input.required<InstanceSettings>();
  /** Petit écran : l'aperçu suit les réglages au lieu de rester sur le côté. */
  readonly isCompact = input(false);
  protected readonly logo = inject(LogoStore);
  protected readonly behaviors = BEHAVIORS;
  protected readonly preBilling = PRE_BILLING;
  protected readonly dateFormats = DATE_FORMATS;
}
