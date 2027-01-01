import { FormBuilder } from '@angular/forms';

import { createRequestForm } from '../request-form';
import { open } from '../../../../testing/page';
import { OrganizationStepComponent } from './organization-step.component';

describe('OrganizationStepComponent', () => {
  it('relie les champs au formulaire de la demande', async () => {
    const form = createRequestForm(new FormBuilder().nonNullable);
    const page = await open(OrganizationStepComponent, { inputs: { form } });
    await page.type('#organization', 'Clinique Neuve');
    expect(form.controls.organization.value).toBe('Clinique Neuve');
    expect(page.all('app-field')).toHaveLength(7);
  });
});
