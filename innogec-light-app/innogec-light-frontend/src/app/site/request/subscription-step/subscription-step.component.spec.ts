import { FormBuilder } from '@angular/forms';
import { TestBed } from '@angular/core/testing';

import { createRequestForm } from '../request-form';
import { OfferStore } from '../../../core/offer.store';
import { open } from '../../../../testing/page';
import { SubscriptionStepComponent } from './subscription-step.component';

describe('SubscriptionStepComponent', () => {
  it('partage ses volumes avec le simulateur', async () => {
    const page = await open(SubscriptionStepComponent, { inputs: { form: createRequestForm(new FormBuilder().nonNullable) } });
    await page.type('#request-trials', '30');
    expect(TestBed.inject(OfferStore).volumes().trials).toBe(30);
    expect(page.find('.request-plan').textContent).toContain('Plan Pro.');
  });
});
