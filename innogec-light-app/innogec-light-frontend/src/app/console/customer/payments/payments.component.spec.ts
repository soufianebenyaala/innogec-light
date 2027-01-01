import { CustomerStore } from '../customer.store';
import { CUSTOMER, payableOf } from '../../../../testing/data';
import { open } from '../../../../testing/page';
import { CustomerPaymentsComponent } from './payments.component';

describe('CustomerPaymentsComponent', () => {
  it('montre les instructions et prévient que le compte bancaire manque', async () => {
    const page = await open(CustomerPaymentsComponent, { account: CUSTOMER, providers: [CustomerStore], answers: { '/api/requests': [payableOf()], '/api/notifications': [] } });
    expect(page.find('.bank-detail--key').textContent).toContain('PAY-0001');
    expect(page.text).toContain('[IBAN à renseigner]');
    expect(page.find('#payment-placeholder-note').textContent).toContain('N’effectuez aucun virement');
  });

  it('demande de confirmer un montant différent', async () => {
    const page = await open(CustomerPaymentsComponent, { account: CUSTOMER, providers: [CustomerStore], answers: { '/api/requests': [payableOf()], '/api/notifications': [] } });
    await page.type('#paidAmount', '1000');
    await page.click(page.button('Envoyer mon justificatif'));
    expect(page.find('#amountConfirmed-error').textContent).toContain('Confirmez ce montant');
    expect(page.text).toContain('Ajoutez votre justificatif de paiement pour continuer.');
  });

  it('ne propose aucun envoi tant que l’équipe vérifie', async () => {
    const request = payableOf({ status: 'PROOF_SUBMITTED', paymentStatus: 'PROOF_SUBMITTED', actions: [] });
    const page = await open(CustomerPaymentsComponent, { account: CUSTOMER, providers: [CustomerStore], answers: { '/api/requests': [request], '/api/notifications': [] } });
    expect(page.has('#proof-form')).toBe(false);
  });
});
