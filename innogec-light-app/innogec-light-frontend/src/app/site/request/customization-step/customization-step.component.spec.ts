import { FormBuilder } from '@angular/forms';

import { createRequestForm } from '../request-form';
import { LogoStore } from '../logo.store';
import { open } from '../../../../testing/page';
import { CustomizationStepComponent } from './customization-step.component';

describe('CustomizationStepComponent', () => {
  const settings = { name: 'Neuve', language: 'fr', trialLabel: '', patientLabel: '', visitLabel: '', color: '#116344', dateFormat: 'JJ/MM/AAAA' };

  it('demande les besoins seulement si la préfacturation est cochée', async () => {
    const form = createRequestForm(new FormBuilder().nonNullable);
    const page = await open(CustomizationStepComponent, { providers: [LogoStore], inputs: { form, settings, values: form.getRawValue() } });
    expect(page.has('#pre-billing-needs')).toBe(false);
    await page.click('#preBilling');
    expect(form.controls.preBilling.value).toBe(true);
    await page.setInput('values', form.getRawValue());
    expect(page.has('#pre-billing-needs')).toBe(true);
  });

  it('place l’aperçu sous les réglages sur un petit écran', async () => {
    const form = createRequestForm(new FormBuilder().nonNullable);
    const page = await open(CustomizationStepComponent, { providers: [LogoStore], inputs: { form, settings, values: form.getRawValue() } });
    expect(page.has('app-instance-preview')).toBe(false);
    await page.setInput('isCompact', true);
    expect(page.has('app-instance-preview')).toBe(true);
  });
});
