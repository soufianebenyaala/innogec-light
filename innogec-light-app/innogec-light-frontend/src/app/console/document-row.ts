import { DocumentType, StoredDocument, SubscriptionRequest } from '../core/models';
import { DOCUMENT_STATUSES, StatusLook } from '../core/workflow';

const TYPES: Record<DocumentType | 'SUMMARY' | 'INSTRUCTIONS', string> = {
  PAYMENT_PROOF: 'Justificatif de paiement',
  ADDITIONAL: 'Document complémentaire',
  LOGO: 'Logo de l’instance',
  SUMMARY: 'Récapitulatif de la demande',
  INSTRUCTIONS: 'Document administratif',
};

export interface DocumentRow {
  id: string;
  name: string;
  type: string;
  at: string;
  status: StatusLook;
  request: SubscriptionRequest;
  action: 'open' | 'download' | 'instructions';
  /** Absent pour un document généré à partir de la demande. */
  file?: StoredDocument;
}

export const toRow = (file: StoredDocument, request: SubscriptionRequest): DocumentRow => ({
  id: file.id,
  name: file.name,
  type: TYPES[file.type],
  at: file.at,
  status: DOCUMENT_STATUSES[file.type === 'LOGO' ? 'AVAILABLE' : file.status],
  request,
  action: 'open',
  file,
});

/** Fichiers envoyés, récapitulatif et instructions de paiement, du plus récent au plus ancien. */
export function documentsOf(request: SubscriptionRequest): DocumentRow[] {
  const generated = { request, status: DOCUMENT_STATUSES.AVAILABLE };
  const rows = request.documents.map((file) => toRow(file, request));
  if (request.submittedAt) {
    rows.push({ ...generated, id: `summary-${request.reference}`, name: `Récapitulatif ${request.reference}`, type: TYPES.SUMMARY, at: request.submittedAt, action: 'download' });
  }
  const { requestedAt, reference } = request.payment;
  if (requestedAt) {
    rows.push({ ...generated, id: `instructions-${request.reference}`, name: `Instructions de paiement ${reference}`, type: TYPES.INSTRUCTIONS, at: requestedAt, action: 'instructions' });
  }
  return rows.sort((a, b) => b.at.localeCompare(a.at));
}
