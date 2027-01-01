import { RequestStatus, SubscriptionRequest, TimelineEvent } from './models';
import { conversationOf, describeStatus, progressOf } from './workflow';

const event = (status: RequestStatus, day: number, message = ''): TimelineEvent => ({ label: status, status, at: `2027-01-0${day}T10:00:00Z`, by: 'ADMIN', message });
const requestOf = (values: Partial<SubscriptionRequest>) => ({ paymentStatus: 'NOT_REQUESTED', resumeStatus: null, timeline: [], comments: [], ...values }) as unknown as SubscriptionRequest;
const statesOf = (request: SubscriptionRequest) => progressOf(request).map(({ state }) => state);

describe('suivi d’une demande', () => {
  it('distingue les étapes franchies, en cours et à venir', () => {
    const steps = progressOf(requestOf({ status: 'AWAITING_PAYMENT', timeline: [event('SUBMITTED', 1), event('AWAITING_PAYMENT', 2)] }));
    expect(steps.map(({ state }) => state)).toEqual(['done', 'current', 'todo', 'todo', 'todo', 'todo', 'todo']);
    expect(steps[1].at).toBe('2027-01-02T10:00:00Z');
    expect(steps[2].at).toBeNull();
  });

  it('garde l’étape interrompue par une demande d’informations', () => {
    expect(statesOf(requestOf({ status: 'INFO_REQUESTED', resumeStatus: 'SUBMITTED' }))[0]).toBe('current');
  });

  it('ne promet rien après un refus', () => {
    expect(statesOf(requestOf({ status: 'REJECTED', timeline: [event('SUBMITTED', 1)] }))).toEqual(['done', ...Array<string>(6).fill('stopped')]);
  });

  it('explique un paiement refusé', () => {
    expect(describeStatus(requestOf({ status: 'AWAITING_PAYMENT', paymentStatus: 'REJECTED' })).text).toContain('refusé');
  });

  it('distingue un brouillon d’une demande qui attend la confirmation de l’e-mail', () => {
    expect(describeStatus(requestOf({ status: 'DRAFT', awaitingEmail: false })).label).toBe('Brouillon');
    expect(describeStatus(requestOf({ status: 'DRAFT', awaitingEmail: true })).label).toBe('E-mail à confirmer');
  });

  it('réunit commentaires et messages des décisions dans l’ordre', () => {
    const messages = conversationOf(
      requestOf({ comments: [{ by: 'CUSTOMER', text: 'Bonjour', at: '2027-01-02T10:00:00Z' }], timeline: [event('SUBMITTED', 1), event('AWAITING_PAYMENT', 3, 'Merci')] }),
    );
    expect(messages.map(({ text }) => text)).toEqual(['Bonjour', 'Merci']);
  });
});
