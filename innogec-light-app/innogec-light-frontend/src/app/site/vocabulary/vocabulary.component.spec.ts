import { TestBed } from '@angular/core/testing';

import { OfferStore } from '../../core/offer.store';
import { open } from '../../../testing/page';
import { VocabularyComponent } from './vocabulary.component';

describe('VocabularyComponent', () => {
  it('montre les termes choisis, puis les reporte dans la demande', async () => {
    const page = await open(VocabularyComponent);
    await page.click('input[value="Étude"]');
    expect(page.find('.instance__tabs').textContent).toContain('Étude');
    await page.click('a.button');
    expect(TestBed.inject(OfferStore).look()).toMatchObject({ trialLabel: 'Étude', patientLabel: 'Patient' });
  });
});
