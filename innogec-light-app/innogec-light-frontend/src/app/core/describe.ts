import { BEHAVIORS, LANGUAGES } from './catalog';
import { formatDateTime, formatDay } from './format';
import { Plan, RequestForm, SubscriptionRequest, Volumes } from './models';
import { PRICE_PENDING_NOTE, isPricePending, priceLabel } from './plans';

/** Transforme une demande en rubriques lisibles : récapitulatif du site, console et document téléchargé. */
export interface Section {
  title: string;
  rows: [string, string][];
}
export type SectionName = 'organization' | 'contact' | 'subscription' | 'configuration' | 'message';

const wordingOf = (form: RequestForm) =>
  [['Essai', form.trialLabel], ['Patient', form.patientLabel], ['Visite', form.visitLabel]]
    .filter(([, value]) => value)
    .map(([original, value]) => `${original} → ${value}`)
    .join(', ');

/** Les lignes vides et les rubriques sans contenu sont omises. */
export function describe(form: RequestForm, volumes: Volumes, plan: Plan | undefined, logoName: string, names?: SectionName[]): Section[] {
  const sections: Record<SectionName, { title: string; rows: [string, string | null | undefined | false][] }> = {
    organization: {
      title: 'Organisation',
      rows: [['Nom', form.organization], ['Type', form.structureType], ['Pays', form.country], ['Adresse', form.address]],
    },
    contact: {
      title: 'Contact',
      rows: [['Nom', form.fullName], ['E-mail', form.email], ['Téléphone', form.phone]],
    },
    subscription: {
      title: 'Abonnement',
      rows: [
        ['Plan', plan?.name],
        ['Essais cliniques', String(volumes.trials)],
        ['Utilisateurs', String(volumes.users)],
        ['Tarif estimé', plan && (isPricePending(plan) ? PRICE_PENDING_NOTE : priceLabel(plan))],
      ],
    },
    configuration: {
      title: 'Configuration souhaitée',
      rows: [
        ['Instance', form.instanceName],
        ['Sous-domaine', form.subdomain],
        ['Langue', LANGUAGES.find(({ value }) => value === form.language)?.label],
        ['Mise en service', form.startDate && formatDay(form.startDate)],
        ['Wording', wordingOf(form)],
        ['Comportement', BEHAVIORS.filter(({ id }) => form[id]).map(({ label }) => label).join(', ')],
        ['Préfacturation', form.preBilling && 'Demandée, modalités à confirmer'],
        ['Besoins de préfacturation', form.preBilling && form.preBillingNeeds],
        ['Couleur principale', form.color],
        ['Format de date', form.dateFormat],
        ['Logo', logoName],
      ],
    },
    message: { title: 'Commentaire du client', rows: [['Message', form.message]] },
  };
  return (names ?? (Object.keys(sections) as SectionName[]))
    .map((name) => ({ title: sections[name].title, rows: sections[name].rows.filter((row): row is [string, string] => Boolean(row[1])) }))
    .filter(({ rows }) => rows.length > 0);
}

export const logoOf = (request: SubscriptionRequest) => request.documents.find(({ type }) => type === 'LOGO');

export const describeRequest = (request: SubscriptionRequest, plans: Plan[], names?: SectionName[]) =>
  describe(request.form, request, plans.find(({ id }) => id === request.planId), logoOf(request)?.name ?? '', names);

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Récapitulatif autonome à télécharger. */
export function summaryFile(request: SubscriptionRequest, plans: Plan[]): Blob {
  const blocks = describeRequest(request, plans)
    .map(({ title, rows }) => `<h2>${title}</h2><table>${rows.map(([term, value]) => `<tr><th>${term}</th><td>${escapeHtml(value)}</td></tr>`).join('')}</table>`)
    .join('');
  const html = `<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><title>Récapitulatif ${request.reference}</title>
<style>body{max-width:720px;margin:40px auto;padding:0 20px;font:16px/1.5 sans-serif;color:#1c2f28}table{width:100%;border-collapse:collapse}th,td{padding:8px 0;border-bottom:1px solid #dbe7e1;text-align:left;vertical-align:top}th{width:220px;font-weight:400}</style>
<h1>Demande ${request.reference}</h1><p>Récapitulatif sans valeur contractuelle.${request.submittedAt ? ` Demande envoyée le ${formatDateTime(request.submittedAt)}.` : ''}</p>${blocks}</html>`;
  return new Blob([html], { type: 'text/html' });
}

export function downloadBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
