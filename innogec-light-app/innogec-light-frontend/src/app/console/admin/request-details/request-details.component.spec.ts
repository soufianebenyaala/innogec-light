import { TestBed } from '@angular/core/testing';

import { SubscriptionRequest } from '../../../core/models';
import { DialogService } from '../../../shared/dialog.service';
import { ADMIN, requestOf } from '../../../../testing/data';
import { open } from '../../../../testing/page';
import { AdminRequestDetailsComponent } from './request-details.component';

describe('AdminRequestDetailsComponent', () => {
  const openWith = (request: SubscriptionRequest) =>
    open(AdminRequestDetailsComponent, { account: ADMIN, inputs: { reference: request.reference }, answers: { [`/api/admin/requests/${request.reference}`]: request } });

  it('propose seulement les décisions autorisées par le serveur, après confirmation', async () => {
    const page = await openWith(requestOf({ actions: ['REQUEST_PAYMENT', 'REJECT_REQUEST'] }));
    expect(page.all('.decision button').map(({ textContent }) => textContent)).toEqual(['Demander le paiement', 'Refuser la demande']);
    await page.click('.decision button');
    page.expectNoCall('/api/admin/requests/IL-2027-0001/decisions');

    const confirming = TestBed.inject(DialogService).current()!.onConfirm({ amount: '1200,50', message: 'Merci' });
    const call = await page.reply('POST', '/api/admin/requests/IL-2027-0001/decisions');
    await confirming;
    expect(call.request.body).toEqual({ action: 'REQUEST_PAYMENT', message: 'Merci', amount: 1200.5 });
  });

  it('garde les commentaires internes à part', async () => {
    const page = await openWith(requestOf({ internalComments: [{ by: 'ADMIN', text: 'À rappeler', at: '2027-01-02T10:00:00Z' }] }));
    expect(page.find('.internal').textContent).toContain('À rappeler');
    expect(page.find('app-conversation').textContent).not.toContain('À rappeler');
    await page.type('#internal', 'Fait');
    await page.click(page.button('Ajouter'));
    const call = await page.reply('POST', '/api/admin/requests/IL-2027-0001/internal-comments');
    expect(call.request.body).toEqual({ text: 'Fait' });
  });
});
