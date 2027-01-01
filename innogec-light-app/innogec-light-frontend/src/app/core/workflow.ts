import { IconName } from './icons';
import { AdminAction, DocumentStatus, PaymentStatus, RequestStatus, Role, SubscriptionRequest } from './models';

/** Textes et apparence des statuts. Les règles de passage d'un statut à l'autre sont sur le serveur (Action.java). */
export type Tone = 'neutral' | 'active' | 'warning' | 'success' | 'danger';
export interface StatusLook {
  label: string;
  tone: Tone;
  icon: IconName;
}
interface RequestStatusLook extends StatusLook {
  text: string;
  next: string;
}

export const REQUEST_STATUSES: Record<RequestStatus, RequestStatusLook> = {
  DRAFT: {
    label: 'Brouillon', tone: 'neutral', icon: 'edit',
    text: 'Cette demande n’est pas encore envoyée. Vous pouvez la compléter à tout moment.',
    next: 'Vérifiez votre configuration, puis envoyez votre demande.',
  },
  SUBMITTED: {
    label: 'Demande envoyée', tone: 'active', icon: 'send',
    text: 'Notre équipe examine votre demande. Vous n’avez rien à faire pour le moment.',
    next: 'Nous étudions votre demande et vous indiquons ensuite comment régler votre abonnement.',
  },
  AWAITING_PAYMENT: {
    label: 'En attente de paiement', tone: 'warning', icon: 'card',
    text: 'Votre demande est prête pour le paiement. Effectuez le virement, puis ajoutez votre justificatif.',
    next: 'Consultez les instructions de paiement, puis envoyez votre justificatif.',
  },
  PROOF_SUBMITTED: {
    label: 'Justificatif envoyé', tone: 'active', icon: 'file',
    text: 'Votre justificatif est enregistré. Il n’a pas encore été vérifié.',
    next: 'Notre équipe confirme la réception de votre justificatif, puis vérifie le paiement.',
  },
  PAYMENT_UNDER_VERIFICATION: {
    label: 'Paiement en vérification', tone: 'active', icon: 'search',
    text: 'Notre équipe contrôle votre paiement. Vous n’avez rien à faire pour le moment.',
    next: 'Nous vous prévenons dès que la vérification est terminée.',
  },
  INFO_REQUESTED: {
    label: 'Informations demandées', tone: 'warning', icon: 'message',
    text: 'Notre équipe a besoin d’une précision pour continuer.',
    next: 'Lisez le message de notre équipe et répondez, avec un document si besoin.',
  },
  PAYMENT_APPROVED: {
    label: 'Paiement validé', tone: 'success', icon: 'check',
    text: 'Votre paiement est validé. Votre demande attend son approbation finale.',
    next: 'Notre équipe termine l’examen de votre demande.',
  },
  APPROVED: {
    label: 'Demande approuvée', tone: 'success', icon: 'shield',
    text: 'Votre demande est approuvée. L’activation de l’instance n’est pas automatique.',
    next: 'Notre équipe vous contacte pour préparer votre instance.',
  },
  REJECTED: {
    label: 'Demande refusée', tone: 'danger', icon: 'close',
    text: 'Votre demande n’a pas été retenue. Lisez le motif ci-dessous.',
    next: 'Vous pouvez nous contacter ou faire une nouvelle demande.',
  },
  COMPLETED: {
    label: 'Terminée', tone: 'success', icon: 'flag',
    text: 'Votre demande est clôturée.',
    next: 'Vous n’avez plus rien à faire pour cette demande.',
  },
};

/** Remplace le texte du statut « En attente de paiement » après un refus. */
const PAYMENT_REJECTED = {
  text: 'Votre dernier justificatif a été refusé. Lisez le motif, puis envoyez un nouveau justificatif.',
  next: 'Corrigez le point signalé, puis envoyez un nouveau justificatif.',
};

/** Remplace le statut « Brouillon » quand la demande attend la confirmation de l'e-mail. */
const AWAITING_EMAIL: RequestStatusLook = {
  label: 'E-mail à confirmer', tone: 'warning', icon: 'alert',
  text: 'Votre demande est prête. Elle part à notre équipe dès que votre adresse e-mail est confirmée.',
  next: 'Ouvrez le lien de confirmation reçu par e-mail.',
};

export const PAYMENT_STATUSES: Record<PaymentStatus, StatusLook> = {
  NOT_REQUESTED: { label: 'Pas encore demandé', tone: 'neutral', icon: 'clock' },
  AWAITING_PAYMENT: { label: 'En attente de paiement', tone: 'warning', icon: 'card' },
  PROOF_SUBMITTED: { label: 'Justificatif envoyé', tone: 'active', icon: 'file' },
  UNDER_VERIFICATION: { label: 'En cours de vérification', tone: 'active', icon: 'search' },
  APPROVED: { label: 'Validé', tone: 'success', icon: 'check' },
  REJECTED: { label: 'Refusé', tone: 'danger', icon: 'close' },
  INFO_REQUESTED: { label: 'Informations demandées', tone: 'warning', icon: 'message' },
};

export const DOCUMENT_STATUSES: Record<DocumentStatus | 'AVAILABLE', StatusLook> = {
  AVAILABLE: { label: 'Disponible', tone: 'neutral', icon: 'file' },
  RECEIVED: { label: 'Envoyé', tone: 'active', icon: 'send' },
  UNDER_VERIFICATION: { label: 'En vérification', tone: 'active', icon: 'search' },
  ACCEPTED: { label: 'Accepté', tone: 'success', icon: 'check' },
  REJECTED: { label: 'Refusé', tone: 'danger', icon: 'close' },
};

export interface ActionLook {
  label: string;
  icon: IconName;
  style: 'primary' | 'danger' | 'outline';
  done: string;
  intro: string;
  message: { label: string; required: boolean };
  reasons?: string[];
}

const OPTIONAL_MESSAGE = { label: 'Message pour le client', required: false };

export const ADMIN_ACTIONS: Record<AdminAction, ActionLook> = {
  REQUEST_PAYMENT: {
    label: 'Demander le paiement', icon: 'card', style: 'primary', done: 'Paiement demandé',
    intro: 'Le client reçoit les instructions de paiement dans son espace.',
    message: { label: 'Instructions complémentaires pour le client', required: false },
  },
  CONFIRM_PROOF: {
    label: 'Confirmer la réception du justificatif', icon: 'search', style: 'primary', done: 'Justificatif reçu, vérification en cours',
    intro: 'Le paiement passe en vérification. Il n’est pas encore validé.',
    message: OPTIONAL_MESSAGE,
  },
  APPROVE_PAYMENT: {
    label: 'Valider le paiement', icon: 'check', style: 'primary', done: 'Paiement validé',
    intro: 'Contrôlez d’abord le règlement sur le compte bancaire. L’application n’effectue aucun contrôle bancaire.',
    message: OPTIONAL_MESSAGE,
  },
  REJECT_PAYMENT: {
    label: 'Refuser le paiement', icon: 'close', style: 'danger', done: 'Paiement refusé',
    intro: 'Le client voit le motif et peut envoyer un nouveau justificatif.',
    reasons: [
      'Montant incorrect',
      'Justificatif illisible',
      'Justificatif sans rapport avec la commande',
      'Règlement non retrouvé sur le compte',
      'Autre',
    ],
    message: { label: 'Explication pour le client', required: true },
  },
  REOPEN_PAYMENT: {
    label: 'Rouvrir la vérification du paiement', icon: 'refresh', style: 'outline', done: 'Vérification du paiement rouverte',
    intro: 'Le paiement n’est plus validé et repasse en vérification.',
    message: OPTIONAL_MESSAGE,
  },
  APPROVE_REQUEST: {
    label: 'Approuver la demande', icon: 'shield', style: 'primary', done: 'Demande approuvée',
    intro: 'Aucune instance n’est créée automatiquement.',
    message: OPTIONAL_MESSAGE,
  },
  COMPLETE: {
    label: 'Marquer comme terminée', icon: 'flag', style: 'primary', done: 'Demande terminée',
    intro: 'C’est la dernière étape : la demande ne pourra plus changer de statut.',
    message: OPTIONAL_MESSAGE,
  },
  REQUEST_INFO: {
    label: 'Demander des informations', icon: 'message', style: 'outline', done: 'Informations complémentaires demandées',
    intro: 'Le client peut répondre par un commentaire et un document. La demande reprend ensuite là où elle en était.',
    message: { label: 'Message pour le client', required: true },
  },
  REJECT_REQUEST: {
    label: 'Refuser la demande', icon: 'close', style: 'danger', done: 'Demande refusée',
    intro: 'Cette décision est définitive et le client en voit le motif.',
    message: { label: 'Motif du refus', required: true },
  },
};

const MILESTONES: { label: string; status: RequestStatus }[] = [
  { label: 'Envoyée', status: 'SUBMITTED' },
  { label: 'Paiement', status: 'AWAITING_PAYMENT' },
  { label: 'Justificatif', status: 'PROOF_SUBMITTED' },
  { label: 'Vérification', status: 'PAYMENT_UNDER_VERIFICATION' },
  { label: 'Paiement validé', status: 'PAYMENT_APPROVED' },
  { label: 'Approuvée', status: 'APPROVED' },
  { label: 'Terminée', status: 'COMPLETED' },
];

export const isClosed = ({ status }: { status: RequestStatus }) => status === 'COMPLETED' || status === 'REJECTED';

/** Statut affiché, en tenant compte d'un paiement refusé ou d'un e-mail à confirmer. */
export function describeStatus(request: SubscriptionRequest): RequestStatusLook {
  if (request.awaitingEmail) return AWAITING_EMAIL;
  const isPaymentRejected = request.status === 'AWAITING_PAYMENT' && request.paymentStatus === 'REJECTED';
  return { ...REQUEST_STATUSES[request.status], ...(isPaymentRejected ? PAYMENT_REJECTED : {}) };
}

export interface ProgressStep {
  label: string;
  state: 'done' | 'current' | 'todo' | 'stopped';
  at: string | null;
}

/** Étapes franchies d'après l'historique réel, sans anticiper les suivantes. */
export function progressOf(request: SubscriptionRequest): ProgressStep[] {
  const reachedAt = (status: RequestStatus) => request.timeline.filter((event) => event.status === status).pop()?.at ?? null;
  if (request.status === 'REJECTED') {
    return MILESTONES.map(({ label, status }) => ({ label, at: reachedAt(status), state: reachedAt(status) ? 'done' : 'stopped' }));
  }
  const current = request.resumeStatus ?? request.status;
  const position = MILESTONES.findIndex(({ status }) => status === current);
  return MILESTONES.map(({ label, status }, index) => {
    const isLast = index === MILESTONES.length - 1;
    const state = index < position || (index === position && isLast) ? 'done' : index === position ? 'current' : 'todo';
    return { label, state, at: state === 'todo' ? null : reachedAt(status) };
  });
}

export interface ConversationMessage {
  by: Role;
  text: string;
  at: string;
  /** Décision à laquelle ce message était joint. */
  context?: string;
}

/** Échanges visibles par le client : commentaires et messages joints aux décisions. */
export function conversationOf(request: SubscriptionRequest): ConversationMessage[] {
  const decisions = request.timeline.filter(({ message }) => message).map(({ by, message, at, label }) => ({ by, text: message, at, context: label }));
  return [...request.comments, ...decisions].sort((a, b) => a.at.localeCompare(b.at));
}
