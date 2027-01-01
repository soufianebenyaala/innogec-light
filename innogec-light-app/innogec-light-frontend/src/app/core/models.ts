/** Données échangées avec l'API. Les dates sont en ISO 8601. */

export type Role = 'CUSTOMER' | 'ADMIN';

export type RequestStatus =
  | 'DRAFT'
  | 'SUBMITTED'
  | 'AWAITING_PAYMENT'
  | 'PROOF_SUBMITTED'
  | 'PAYMENT_UNDER_VERIFICATION'
  | 'INFO_REQUESTED'
  | 'PAYMENT_APPROVED'
  | 'APPROVED'
  | 'REJECTED'
  | 'COMPLETED';

export type PaymentStatus =
  | 'NOT_REQUESTED'
  | 'AWAITING_PAYMENT'
  | 'PROOF_SUBMITTED'
  | 'UNDER_VERIFICATION'
  | 'APPROVED'
  | 'REJECTED'
  | 'INFO_REQUESTED';

export type CustomerAction = 'SUBMIT' | 'SUBMIT_PROOF' | 'ANSWER_INFO';

export type AdminAction =
  | 'REQUEST_PAYMENT'
  | 'CONFIRM_PROOF'
  | 'APPROVE_PAYMENT'
  | 'REJECT_PAYMENT'
  | 'REOPEN_PAYMENT'
  | 'APPROVE_REQUEST'
  | 'COMPLETE'
  | 'REQUEST_INFO'
  | 'REJECT_REQUEST';

/** Une limite ou un prix null signifie « sans limite » ou « à définir ». */
export interface Plan {
  id: string;
  name: string;
  maxTrials: number | null;
  maxUsers: number | null;
  monthlyPrice: number | null;
  onQuote: boolean;
}

export interface AppConfig {
  demo: boolean;
  googleLogin: boolean;
  /** Faux sans serveur d'envoi : ni confirmation d'adresse, ni mot de passe oublié. */
  emails: boolean;
  plans: Plan[];
  payment: { monthsBilled: number; bankDetails: { label: string; value: string | null }[] };
}

export interface Profile {
  fullName: string;
  organization: string;
  contactEmail: string;
  phone: string;
  address: string;
  country: string;
}

export interface Account {
  role: Role;
  email: string;
  emailVerified: boolean;
  profile: Profile;
}

export interface Volumes {
  trials: number;
  users: number;
}

export interface RequestForm {
  organization: string;
  structureType: string;
  country: string;
  address: string;
  fullName: string;
  email: string;
  phone: string;
  instanceName: string;
  subdomain: string;
  language: string;
  startDate: string | null;
  trialLabel: string;
  patientLabel: string;
  visitLabel: string;
  mandatoryCriteria: boolean;
  visitAlerts: boolean;
  preBilling: boolean;
  preBillingNeeds: string;
  color: string;
  dateFormat: string;
  message: string;
}

export interface RequestOrder extends Volumes {
  form: RequestForm;
  consent: boolean;
  keepLogo: boolean;
  submit: boolean;
}

export type DocumentType = 'PAYMENT_PROOF' | 'ADDITIONAL' | 'LOGO';
export type DocumentStatus = 'RECEIVED' | 'UNDER_VERIFICATION' | 'ACCEPTED' | 'REJECTED';

export interface StoredDocument {
  id: string;
  type: DocumentType;
  status: DocumentStatus;
  name: string;
  mime: string;
  size: number;
  /** Donnée fictive de démonstration : aucun fichier n'est joint. */
  sample: boolean;
  at: string;
}

export interface PaymentDeclaration {
  method: string;
  paidOn: string | null;
  transferReference: string;
  accountHolder: string;
  paidAmount: number | null;
  comment: string;
}

export interface PaymentSubmission extends PaymentDeclaration {
  documentId: string;
  at: string;
  rejectionReason: string;
}

export interface TimelineEvent {
  label: string;
  at: string;
  by: Role;
  message: string;
  status: RequestStatus;
}

export interface RequestComment {
  by: Role;
  text: string;
  at: string;
}

export interface SubscriptionRequest extends Volumes {
  reference: string;
  status: RequestStatus;
  /** Brouillon qui partira à l'équipe dès que l'e-mail sera confirmé. */
  awaitingEmail: boolean;
  paymentStatus: PaymentStatus;
  resumeStatus: RequestStatus | null;
  planId: string;
  form: RequestForm;
  createdAt: string;
  submittedAt: string | null;
  updatedAt: string;
  payment: {
    reference: string;
    amount: number | null;
    instructions: string;
    requestedAt: string | null;
    submissions: PaymentSubmission[];
  };
  timeline: TimelineEvent[];
  comments: RequestComment[];
  /** Présent seulement dans les réponses faites à l'administration. */
  internalComments?: RequestComment[];
  documents: StoredDocument[];
  /** Actions possibles maintenant pour la personne connectée. */
  actions: (CustomerAction | AdminAction)[];
}

export interface RequestSummary {
  reference: string;
  organization: string;
  fullName: string;
  email: string;
  planId: string;
  status: RequestStatus;
  paymentStatus: PaymentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Activity {
  reference: string;
  organization: string;
  event: TimelineEvent;
}

export interface AppNotification {
  id: number;
  reference: string;
  title: string;
  message: string;
  at: string;
  read: boolean;
}

export interface ContactForm {
  name: string;
  email: string;
  organization: string;
  topic: string;
  message: string;
}

export interface ContactMessage extends ContactForm {
  id: number;
  at: string;
  handled: boolean;
}
