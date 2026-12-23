/*
 * Modèle des demandes de paiement et stockage de démonstration.
 * - localStorage : la demande et les métadonnées du justificatif, jamais le fichier.
 * - IndexedDB : le fichier lui-même, pour l’aperçu dans la page de vérification.
 * Aucun des deux n’est un stockage sécurisé. En production, tout passe par un serveur.
 */
const PaymentRequests = (() => {
  const STORAGE_KEY = 'innogec-light.payment-requests';
  const DATABASE = { name: 'innogec-light-demo', store: 'proofs' };

  /* Statuts atteignables depuis chaque statut. La décision est toujours manuelle. */
  const TRANSITIONS = {
    awaiting_payment: ['proof_submitted'],
    proof_submitted: ['under_review', 'approved', 'rejected', 'info_requested'],
    under_review: ['approved', 'rejected', 'info_requested'],
    approved: ['under_review'],
    rejected: ['proof_submitted', 'under_review'],
    info_requested: ['proof_submitted', 'under_review'],
  };

  /* ---------- Lecture et écriture ---------- */

  function readAll() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  const writeAll = (requests) => localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));

  const list = () => readAll().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const find = (reference) => readAll().find((request) => request.reference === reference);

  function save(request) {
    const others = readAll().filter(({ reference }) => reference !== request.reference);
    writeAll([...others, request]);
    return request;
  }

  function nextReference() {
    const prefix = `${PAYMENT_CONFIG.referencePrefix}-${new Date().getFullYear()}-`;
    const numbers = readAll()
      .filter(({ reference }) => reference.startsWith(prefix))
      .map(({ reference }) => Number(reference.slice(prefix.length)));
    return prefix + String(Math.max(0, ...numbers) + 1).padStart(4, '0');
  }

  /* ---------- Modèle ---------- */

  /* Montant attendu, ou null tant que le prix du plan n’est pas renseigné. */
  function expectedAmount(planId) {
    const plan = INNOGEC_CONFIG.plans.find(({ id }) => id === planId);
    if (!plan || plan.onQuote || plan.monthlyPrice === null) return null;
    return plan.monthlyPrice * PAYMENT_CONFIG.billing.monthsBilled;
  }

  /* Crée la demande, ou met à jour celle qui attend encore son paiement. */
  function createOrUpdate(order, existing) {
    const now = new Date().toISOString();
    const base = existing || {
      reference: nextReference(),
      createdAt: now,
      submittedAt: null,
      status: 'awaiting_payment',
      paidAmount: null,
      paymentMethod: PAYMENT_CONFIG.methods[0].id,
      paymentDate: '',
      transferReference: '',
      accountHolder: '',
      proof: null,
      reviewComments: [],
      customerMessage: '',
      rejectionReason: '',
      history: [{ status: 'awaiting_payment', at: now }],
    };
    return save({
      ...base,
      customer: order.customer,
      subscription: { ...order.subscription, frequency: PAYMENT_CONFIG.billing.frequencyLabel },
      instance: order.instance,
      expectedAmount: expectedAmount(order.subscription.planId),
    });
  }

  function changeStatus(request, status, changes = {}) {
    if (!TRANSITIONS[request.status].includes(status)) {
      throw new Error(`Changement de statut impossible : ${request.status} vers ${status}`);
    }
    const at = new Date().toISOString();
    return save({ ...request, ...changes, status, history: [...request.history, { status, at }] });
  }

  const canChangeTo = (request, status) => TRANSITIONS[request.status].includes(status);
  const canSubmitProof = (request) => canChangeTo(request, 'proof_submitted');

  /* Enregistre le fichier puis la demande. Le statut n’indique jamais un paiement validé. */
  async function submitProof(request, payment, file) {
    const isStored = await storeFile(request.reference, file.blob);
    return changeStatus(request, 'proof_submitted', {
      ...payment,
      proof: { name: file.name, size: file.blob.size, type: file.blob.type, isStored },
      submittedAt: new Date().toISOString(),
      customerMessage: '',
      rejectionReason: '',
    });
  }

  function addComment(request, text) {
    const comment = { text, at: new Date().toISOString() };
    return save({ ...request, reviewComments: [...request.reviewComments, comment] });
  }

  /* ---------- Fichiers (IndexedDB) ---------- */

  function openDatabase() {
    return new Promise((resolve, reject) => {
      const opening = indexedDB.open(DATABASE.name, 1);
      opening.onupgradeneeded = () => opening.result.createObjectStore(DATABASE.store);
      opening.onsuccess = () => resolve(opening.result);
      opening.onerror = () => reject(opening.error);
    });
  }

  async function withStore(mode, action) {
    const database = await openDatabase();
    try {
      return await new Promise((resolve, reject) => {
        const transaction = database.transaction(DATABASE.store, mode);
        const operation = action(transaction.objectStore(DATABASE.store));
        transaction.oncomplete = () => resolve(operation.result);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      database.close();
    }
  }

  /* Le parcours continue même si le navigateur refuse de garder le fichier. */
  async function storeFile(reference, blob) {
    try {
      await withStore('readwrite', (store) => store.put(blob, reference));
      return true;
    } catch {
      return false;
    }
  }

  async function readFile(reference) {
    try {
      return (await withStore('readonly', (store) => store.get(reference))) || null;
    } catch {
      return null;
    }
  }

  /* Efface toutes les demandes et tous les justificatifs de ce navigateur. */
  async function clear() {
    await withStore('readwrite', (store) => store.clear());
    localStorage.removeItem(STORAGE_KEY);
  }

  /* Prévient quand un autre onglet modifie les demandes. */
  function onExternalChange(callback) {
    window.addEventListener('storage', ({ key }) => {
      if (key === STORAGE_KEY || key === null) callback();
    });
  }

  /* ---------- Mise en forme ---------- */

  function formatAmount(amount) {
    if (amount === null) return `${INNOGEC_CONFIG.pricing.placeholder} à définir`;
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: INNOGEC_CONFIG.pricing.currency }).format(amount);
  }

  function formatSize(bytes) {
    const format = (value) => value.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
    if (bytes >= 1024 * 1024) return `${format(bytes / (1024 * 1024))} Mo`;
    return bytes >= 1024 ? `${format(bytes / 1024)} Ko` : `${bytes} octets`;
  }

  const formatDate = (iso) => iso.split('-').reverse().join('/');
  const formatDateTime = (iso) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
  const methodLabel = (id) => PAYMENT_CONFIG.methods.find((method) => method.id === id)?.label || id;
  const typeLabel = (mime) => PAYMENT_CONFIG.proof.types.find((type) => type.mime === mime)?.label || mime;

  /* Compare en centimes. Renvoie null quand la comparaison est impossible. */
  function amountsDiffer(expected, paid) {
    if (expected === null || paid === null) return null;
    return Math.round(expected * 100) !== Math.round(paid * 100);
  }

  function createBadge(status) {
    const { label, tone } = PAYMENT_CONFIG.statuses[status];
    return Dom.createElement('span', { className: `badge badge--${tone}`, text: label });
  }

  /* Lignes de récapitulatif, communes au client et à la vérification interne. */
  const describe = {
    customer: ({ customer }) => [
      ['Nom', customer.fullName],
      ['Organisation', customer.organization],
      ['E-mail', customer.email],
      ['Téléphone', customer.phone],
      ['Message', customer.message],
    ],
    order: ({ customer, subscription, expectedAmount: amount }) => [
      ['Organisation', customer.organization],
      ['Plan', subscription.planName],
      ['Essais cliniques', String(subscription.trials)],
      ['Utilisateurs', String(subscription.users)],
      ['Prix de l’abonnement', subscription.priceLabel],
      ['Fréquence de paiement', subscription.frequency],
      ['Montant à payer', formatAmount(amount)],
    ],
    instance: ({ instance }) => instance,
    payment: (request) => [
      ['Moyen de paiement', methodLabel(request.paymentMethod)],
      ['Montant attendu', formatAmount(request.expectedAmount)],
      ['Montant versé', request.paidAmount === null ? 'Non précisé' : formatAmount(request.paidAmount)],
      ['Date du paiement', request.paymentDate && formatDate(request.paymentDate)],
      ['Référence du virement', request.transferReference],
      ['Titulaire du compte', request.accountHolder],
      ['Justificatif', request.proof && `${request.proof.name} (${typeLabel(request.proof.type)}, ${formatSize(request.proof.size)})`],
    ],
  };

  return {
    list, find, createOrUpdate, changeStatus, canChangeTo, canSubmitProof, submitProof, addComment, readFile, clear,
    onExternalChange, formatAmount, formatSize, formatDateTime, typeLabel, amountsDiffer, createBadge, describe,
  };
})();
