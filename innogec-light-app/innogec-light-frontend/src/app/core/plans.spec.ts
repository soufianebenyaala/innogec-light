import { PRE_BILLING } from './catalog';
import { Plan } from './models';
import { explainPlan, limitLabels, optionNote, priceLabel, recommendPlan } from './plans';

const PLANS: Plan[] = [
  { id: 'essentiel', name: 'Essentiel', maxTrials: 10, maxUsers: 10, monthlyPrice: null, onQuote: false },
  { id: 'pro', name: 'Pro', maxTrials: 50, maxUsers: 50, monthlyPrice: 99.5, onQuote: false },
  { id: 'entreprise', name: 'Entreprise', maxTrials: null, maxUsers: null, monthlyPrice: null, onQuote: true },
];

describe('plans', () => {
  it.each([
    [10, 10, 'essentiel'],
    [11, 1, 'pro'],
    [1, 50, 'pro'],
    [51, 1, 'entreprise'],
    [9999, 9999, 'entreprise'],
  ])('conseille le premier plan qui couvre %i essais et %i utilisateurs', (trials, users, expected) => {
    expect(recommendPlan(PLANS, { trials, users }).id).toBe(expected);
  });

  it('explique la limite dépassée', () => {
    expect(explainPlan(PLANS, { trials: 1, users: 1 })).toContain('tiennent dans les limites du plan Essentiel');
    expect(explainPlan(PLANS, { trials: 11, users: 12 })).toBe('Vous dépassez la limite du plan Essentiel : 10 essais et 10 utilisateurs.');
  });

  it('n’invente aucun prix', () => {
    expect(priceLabel(PLANS[0])).toBe('[PRIX] / mois');
    expect(priceLabel(PLANS[1]).replace(/\s/g, ' ')).toBe('99,5 € / mois');
    expect(priceLabel(PLANS[2])).toBe('Sur devis');
  });

  it('décrit les limites et les options', () => {
    expect(limitLabels(PLANS, PLANS[2])).toEqual(['Au-delà de 50 essais ou 50 utilisateurs']);
    expect(optionNote(PLANS, PRE_BILLING, PLANS[0])).toContain('à partir du plan Entreprise');
    expect(optionNote(PLANS, PRE_BILLING, PLANS[2])).toContain('Prévu dans votre plan');
  });
});
