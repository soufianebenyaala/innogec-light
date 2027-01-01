import { Account, AppConfig, RequestForm, StoredDocument, SubscriptionRequest } from '../app/core/models';

/** Données fictives des tests. */
export const CONFIG: AppConfig = {
  demo: false,
  googleLogin: false,
  emails: true,
  plans: [
    { id: 'essentiel', name: 'Essentiel', maxTrials: 10, maxUsers: 10, monthlyPrice: null, onQuote: false },
    { id: 'pro', name: 'Pro', maxTrials: 50, maxUsers: 50, monthlyPrice: null, onQuote: false },
    { id: 'entreprise', name: 'Entreprise', maxTrials: null, maxUsers: null, monthlyPrice: null, onQuote: true },
  ],
  payment: { monthsBilled: 1, bankDetails: [{ label: 'IBAN', value: null }] },
};

export const CUSTOMER: Account = {
  role: 'CUSTOMER',
  email: 'nour@clinique.fr',
  emailVerified: true,
  profile: { fullName: 'Nour Essai', organization: 'Clinique Neuve', contactEmail: 'nour@clinique.fr', phone: '', address: '', country: 'France' },
};

export const ADMIN: Account = { ...CUSTOMER, role: 'ADMIN', email: 'equipe@innogec.fr' };

export const FORM: RequestForm = {
  organization: 'Clinique Neuve',
  structureType: 'Centre investigateur',
  country: 'France',
  address: '',
  fullName: 'Nour Essai',
  email: 'nour@clinique.fr',
  phone: '',
  instanceName: 'Neuve',
  subdomain: 'neuve',
  language: 'fr',
  startDate: null,
  trialLabel: '',
  patientLabel: '',
  visitLabel: '',
  mandatoryCriteria: false,
  visitAlerts: false,
  preBilling: false,
  preBillingNeeds: '',
  color: '#116344',
  dateFormat: 'JJ/MM/AAAA',
  message: '',
};

export const PROOF: StoredDocument = {
  id: 'doc-1',
  type: 'PAYMENT_PROOF',
  status: 'RECEIVED',
  name: 'virement.pdf',
  mime: 'application/pdf',
  size: 2048,
  sample: false,
  at: '2027-01-03T10:00:00Z',
};

export const requestOf = (values: Partial<SubscriptionRequest> = {}): SubscriptionRequest => ({
  reference: 'IL-2027-0001',
  status: 'SUBMITTED',
  awaitingEmail: false,
  paymentStatus: 'NOT_REQUESTED',
  resumeStatus: null,
  planId: 'essentiel',
  trials: 4,
  users: 6,
  form: FORM,
  createdAt: '2027-01-01T10:00:00Z',
  submittedAt: '2027-01-01T10:00:00Z',
  updatedAt: '2027-01-02T10:00:00Z',
  payment: { reference: 'PAY-0001', amount: null, instructions: '', requestedAt: null, submissions: [] },
  timeline: [{ label: 'Demande envoyée', at: '2027-01-01T10:00:00Z', by: 'CUSTOMER', message: '', status: 'SUBMITTED' }],
  comments: [],
  documents: [],
  actions: [],
  ...values,
});

/** Demande dont l'équipe a demandé le paiement. */
export const payableOf = (values: Partial<SubscriptionRequest> = {}): SubscriptionRequest =>
  requestOf({
    status: 'AWAITING_PAYMENT',
    paymentStatus: 'AWAITING_PAYMENT',
    payment: { reference: 'PAY-0001', amount: 1200, instructions: '', requestedAt: '2027-01-02T10:00:00Z', submissions: [] },
    actions: ['SUBMIT_PROOF'],
    ...values,
  });
