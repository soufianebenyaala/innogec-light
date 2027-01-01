/** Mise en forme des dates, montants et tailles. */
const CURRENCY = 'EUR'; // À valider par Innosoft.

export const formatDateTime = (iso: string) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
export const formatDate = (iso: string) => new Date(iso).toLocaleDateString('fr-FR', { dateStyle: 'medium' });

/** « 2026-12-24 » devient « 24/12/2026 », sans décalage de fuseau horaire. */
export const formatDay = (day: string) => day.split('-').reverse().join('/');

export const toIsoDay = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
export const today = () => toIsoDay(new Date());

export const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`;

export function formatAmount(value: number | null, { hideZeroCents = false } = {}): string {
  if (value === null) return 'À confirmer';
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: CURRENCY, minimumFractionDigits: hideZeroCents ? 0 : 2 }).format(value);
}

export function formatSize(bytes: number): string {
  const format = (value: number) => value.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  if (bytes >= 1024 * 1024) return `${format(bytes / (1024 * 1024))} Mo`;
  return bytes >= 1024 ? `${format(bytes / 1024)} Ko` : `${bytes} octets`;
}

/** Accepte « 1 200,50 », « 1200.50 » ou « 1200,50 € ». NaN si illisible, null si vide. */
export function parseAmount(text: string): number | null {
  const cleaned = text.replace(/[\s\u00a0\u202f€]/g, '').replace(',', '.');
  if (!cleaned) return null;
  const value = /^\d{1,9}(\.\d{1,2})?$/.test(cleaned) ? Number(cleaned) : NaN;
  return value === 0 ? NaN : value;
}

/** Compare deux montants au centime, sans erreur d'arrondi. */
export const isSameAmount = (first: number, second: number) => Math.round(first * 100) === Math.round(second * 100);
