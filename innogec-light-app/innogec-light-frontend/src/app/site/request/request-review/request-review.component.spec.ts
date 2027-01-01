import { ADMIN, CUSTOMER } from '../../../../testing/data';
import { open } from '../../../../testing/page';
import { RequestReviewComponent } from './request-review.component';

describe('RequestReviewComponent', () => {
  const inputs = { sections: [{ title: 'Organisation', rows: [['Nom', 'Clinique Neuve']] }], profile: CUSTOMER.profile };

  it('demande un compte à une personne non connectée', async () => {
    const page = await open(RequestReviewComponent, { inputs });
    expect(page.find('.recap').textContent).toContain('Clinique Neuve');
    expect(page.has('app-account-step')).toBe(true);
    expect(await page.component.connect()).toBe(false);
  });

  it('distingue l’envoi du brouillon', async () => {
    const page = await open(RequestReviewComponent, { inputs, account: CUSTOMER });
    const saved = vi.fn();
    page.component.saved.subscribe(saved);
    expect(page.has('app-account-step')).toBe(false);
    await page.click(page.button('Confirmer et envoyer'));
    await page.click(page.button('Enregistrer comme brouillon'));
    expect(saved.mock.calls).toEqual([[true], [false]]);
  });

  it('empêche un compte d’administration de commander', async () => {
    const page = await open(RequestReviewComponent, { inputs, account: ADMIN });
    expect(page.text).not.toContain('Confirmer et envoyer');
  });
});
