import { CUSTOMER, requestOf } from '../../../../testing/data';
import { Page, open } from '../../../../testing/page';
import { RequestSectionComponent } from './request-section.component';

describe('RequestSectionComponent', () => {
  const next = (page: Page<RequestSectionComponent>) => page.click('.request__form button[type=submit]');
  const visibleStep = (page: Page<RequestSectionComponent>) => page.all('.form-step').findIndex((step) => !step.hidden);

  it('ne passe pas une étape incomplète', async () => {
    const page = await open(RequestSectionComponent);
    await next(page);
    expect(visibleStep(page)).toBe(0);
    expect(page.find('.form-status').textContent).toBe('4 champs sont à corriger avant de continuer.');
  });

  it('traverse les quatre étapes, puis envoie la demande', async () => {
    const page = await open(RequestSectionComponent, { account: CUSTOMER });
    await next(page);
    expect(visibleStep(page)).toBe(1);
    await page.type('#instanceName', 'Clinique Été');
    expect(page.find<HTMLInputElement>('#subdomain').value).toBe('clinique-ete');
    await next(page);
    await next(page);
    await page.click('#consent');
    await next(page);
    expect(page.find('.request-review').textContent).toContain('Clinique Été');

    await page.click(page.button('Confirmer et envoyer'));
    const call = await page.reply('POST', '/api/requests', requestOf());
    expect((call.request.body as FormData).has('order')).toBe(true);
    expect(page.find('#done-reference').textContent).toBe('IL-2027-0001');
  });

  it('reprend un brouillon enregistré sur le serveur', async () => {
    const draft = requestOf({ status: 'DRAFT', trials: 30 });
    const page = await open(RequestSectionComponent, { account: CUSTOMER, inputs: { draft: draft.reference }, answers: { [`/api/requests/${draft.reference}`]: draft } });
    expect(page.find<HTMLInputElement>('#instanceName').value).toBe('Neuve');
    expect(page.find<HTMLInputElement>('#request-trials').value).toBe('30');
    expect(page.find('.notice').textContent).toContain('Votre accord est à redonner');
  });
});
