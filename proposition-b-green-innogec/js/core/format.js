/* Mise en forme des dates, montants et tailles. */
const Format = (() => {
  const dateTime = (iso) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
  const date = (iso) => new Date(iso).toLocaleDateString('fr-FR', { dateStyle: 'medium' });

  /* « 2026-12-24 » devient « 24/12/2026 », sans décalage de fuseau horaire. */
  const dayField = (value) => value.split('-').reverse().join('/');

  const isoDay = (day) => [day.getFullYear(), day.getMonth() + 1, day.getDate()]
    .map((part) => String(part).padStart(2, '0')).join('-');
  const today = () => isoDay(new Date());

  const amount = (value) => (value === null || value === undefined
    ? 'À confirmer'
    : new Intl.NumberFormat('fr-FR', { style: 'currency', currency: INNOGEC_CONFIG.pricing.currency }).format(value));

  function size(bytes) {
    const format = (value) => value.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
    if (bytes >= 1024 * 1024) return `${format(bytes / (1024 * 1024))} Mo`;
    return bytes >= 1024 ? `${format(bytes / 1024)} Ko` : `${bytes} octets`;
  }

  /* Accepte « 1 200,50 », « 1200.50 » ou « 1200,50 € ». NaN si illisible, null si vide. */
  function parseAmount(text) {
    const cleaned = text.replace(/[\s\u00a0\u202f€]/g, '').replace(',', '.');
    if (!cleaned) return null;
    const value = /^\d{1,9}(\.\d{1,2})?$/.test(cleaned) ? Number(cleaned) : NaN;
    return value === 0 ? NaN : value;
  }

  const plural = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`;

  return { dateTime, date, dayField, isoDay, today, amount, size, parseAmount, plural };
})();
