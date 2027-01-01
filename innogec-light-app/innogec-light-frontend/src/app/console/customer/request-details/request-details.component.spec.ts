import { TestBed } from '@angular/core/testing';

import { CustomerStore } from '../customer.store';
import { DialogService } from '../../../shared/dialog.service';
import { ToastService } from '../../../shared/toast.service';
import { CUSTOMER, requestOf } from '../../../../testing/data';
import { open } from '../../../../testing/page';
import { CustomerRequestDetailsComponent } from './request-details.component';

describe('CustomerRequestDetailsComponent', () => {
  it('répond à une demande d’informations', async () => {
    const page = await open(CustomerRequestDetailsComponent, { account: CUSTOMER, providers: [CustomerStore], inputs: { reference: 'IL-2027-0001' }, answers: { '/api/requests/IL-2027-0001': requestOf({ status: 'INFO_REQUESTED', resumeStatus: 'SUBMITTED' }), '/api/requests': [], '/api/notifications': [] } });
    expect(page.find('#reply-document')).toBeTruthy();
    await page.type('#reply', 'Voici la précision.');
    await page.click(page.button('Envoyer ma réponse'));
    const call = await page.reply('POST', '/api/requests/IL-2027-0001/answer');
    expect((call.request.body as FormData).get('text')).toBe('Voici la précision.');
    expect(TestBed.inject(ToastService).list().at(-1)?.text).toBe('Votre réponse est enregistrée.');
  });

  it('demande une confirmation avant d’envoyer un brouillon', async () => {
    const page = await open(CustomerRequestDetailsComponent, { account: CUSTOMER, providers: [CustomerStore], inputs: { reference: 'IL-2027-0001' }, answers: { '/api/requests/IL-2027-0001': requestOf({ status: 'DRAFT', submittedAt: null }), '/api/requests': [], '/api/notifications': [] } });
    await page.click(page.button('Envoyer la demande'));
    expect(TestBed.inject(DialogService).current()?.title).toBe('Envoyer cette demande ?');
    page.expectNoCall('/api/requests/IL-2027-0001/submit');
  });
});
