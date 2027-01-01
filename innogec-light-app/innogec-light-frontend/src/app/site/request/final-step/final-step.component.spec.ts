import { FormBuilder } from '@angular/forms';

import { createRequestForm } from '../request-form';
import { open } from '../../../../testing/page';
import { FinalStepComponent } from './final-step.component';

describe('FinalStepComponent', () => {
  it('relie l’accord au formulaire et affiche son erreur', async () => {
    const form = createRequestForm(new FormBuilder().nonNullable);
    const page = await open(FinalStepComponent, { inputs: { form, consentError: 'Votre accord est nécessaire.' } });
    expect(page.find('#consent-error').textContent).toBe('Votre accord est nécessaire.');
    expect(page.find('#consent').getAttribute('aria-invalid')).toBe('true');
    await page.click('#consent');
    expect(form.controls.consent.value).toBe(true);
  });
});
