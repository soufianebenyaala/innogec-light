import { FormControl } from '@angular/forms';

import { PRE_BILLING } from '../../../core/catalog';
import { open } from '../../../../testing/page';
import { OptionCheckComponent } from './option-check.component';

describe('OptionCheckComponent', () => {
  it('coche l’option et dit quel plan la comprend', async () => {
    const control = new FormControl(false, { nonNullable: true });
    const page = await open(OptionCheckComponent, { inputs: { option: PRE_BILLING, control } });
    await page.click('input');
    expect(control.value).toBe(true);
    expect(page.find('small').textContent).toContain('Entreprise');
  });
});
