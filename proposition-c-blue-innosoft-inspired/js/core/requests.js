/* Accès aux demandes pour le site et la console. Seul point de contact entre les pages et les données. */
const Requests = (() => {
  const byRecent = (a, b) => b.updatedAt.localeCompare(a.updatedAt);
  const customerAccount = () => Auth.accounts.find(({ role }) => role === 'customer');

  /* Le client ne reçoit jamais les commentaires internes. */
  function forCustomer({ internalComments, ...request }) {
    return request;
  }

  /* L’administration ne voit pas les brouillons. */
  function list(account) {
    const { requests } = Store.read();
    return (account.role === 'admin'
      ? requests.filter(({ status }) => status !== 'draft')
      : requests.filter(({ customerId }) => customerId === account.id).map(forCustomer)
    ).sort(byRecent);
  }

  const find = (account, reference) => list(account).find((request) => request.reference === reference) || null;

  /* Les demandes du site sont rattachées au compte client de démonstration, avec ses coordonnées à jour. */
  function saveOrder(order, { draftReference = null, submit }) {
    return Store.update((state) => {
      const customerId = customerAccount().id;
      const draft = draftReference && state.requests.find((request) => (
        request.reference === draftReference && request.customerId === customerId && request.status === 'draft'
      ));
      const request = draft || Workflow.create(state, order, { customerId });
      if (draft) {
        Workflow.applyOrder(draft, order);
        draft.updatedAt = new Date().toISOString();
      }
      const { fullName, organization, email, phone, address, country } = order.form;
      state.profiles[customerId] = { fullName, organization, email, phone, address, country };
      return submit ? Workflow.perform(state, request.reference, 'submit') : request;
    });
  }

  const deleteDraft = (reference) => Store.update((state) => {
    state.requests = state.requests.filter((request) => request.reference !== reference || request.status !== 'draft');
  });

  /* upload : { name, blob }. Le fichier va dans IndexedDB, la demande ne garde que ses métadonnées. */
  async function perform(reference, actionId, { upload, ...details } = {}) {
    if (!upload) return Store.update((state) => Workflow.perform(state, reference, actionId, details));
    const file = { id: Workflow.newId('file'), name: upload.name, mime: upload.blob.type, size: upload.blob.size };
    await Files.put(file.id, upload.blob);
    return Store.update((state) => Workflow.perform(state, reference, actionId, { ...details, file }));
  }

  const addComment = (reference, comment) => Store.update((state) => Workflow.addComment(state, reference, comment));
  const addInternalComment = (reference, text) => Store.update((state) => Workflow.addInternalComment(state, reference, { text }));

  /* Une commande existe dès que le paiement a été demandé. */
  const orders = (account) => list(account).filter(({ payment }) => payment.requestedAt);

  /* ---------- Documents ---------- */

  /* Récapitulatif et instructions sont générés à la demande, à partir des données de la demande. */
  function documentsOf(request) {
    const generated = [];
    if (request.submittedAt) generated.push({ id: `summary-${request.reference}`, type: 'summary', name: `Récapitulatif ${request.reference}`, at: request.submittedAt, status: 'available' });
    if (request.payment.requestedAt) generated.push({ id: `instructions-${request.reference}`, type: 'instructions', name: `Instructions de paiement ${request.payment.reference}`, at: request.payment.requestedAt, status: 'available' });
    return [...request.documents, ...generated]
      .map((document) => ({ ...document, reference: request.reference }))
      .sort((a, b) => b.at.localeCompare(a.at));
  }

  /* ---------- Notifications et profil ---------- */

  const notifications = (account) => Store.read().notifications
    .filter(({ customerId }) => customerId === account.id)
    .sort((a, b) => b.at.localeCompare(a.at));

  const markRead = (account, id = null) => Store.update((state) => {
    state.notifications
      .filter((item) => item.customerId === account.id && (id === null || item.id === id))
      .forEach((item) => { item.read = true; });
  });

  const profile = (account) => Store.read().profiles[account.id] || null;
  const saveProfile = (account, values) => Store.update((state) => { state.profiles[account.id] = values; });

  return {
    list, find, saveOrder, deleteDraft, perform, addComment, addInternalComment, orders, documentsOf,
    notifications, markRead, profile, saveProfile,
  };
})();
