/*
 * Espace interne de vérification (démonstration).
 * Une décision ici change seulement le statut dans ce navigateur : aucune opération bancaire n’est contrôlée.
 */
(() => {
  'use strict';

  const { byId, createElement, fillSummary, setFieldError } = Dom;
  const { statuses, rejectionReasons } = PAYMENT_CONFIG;
  const decisionForm = byId('decision-form');
  const commentForm = byId('comment-form');

  const DECISIONS = {
    approved: { submit: 'Valider le paiement', help: 'Vérifiez d’abord le règlement sur le compte bancaire de l’entreprise.' },
    rejected: { submit: 'Refuser le paiement', help: 'Le client lira votre explication et pourra envoyer un nouveau justificatif.' },
    info_requested: { submit: 'Demander des informations', help: 'Le client lira votre message et pourra envoyer un nouveau justificatif.' },
  };

  let filter = 'all';
  let selectedReference = null;
  let previewUrl = null;

  /* ---------- Liste ---------- */

  function renderFilters(requests) {
    const options = [['all', 'Toutes'], ...Object.entries(statuses).map(([id, { label }]) => [id, label])];
    byId('review-filter').replaceChildren(...options.map(([id, label]) => {
      const count = id === 'all' ? requests.length : requests.filter(({ status }) => status === id).length;
      return new Option(`${label} (${count})`, id, false, id === filter);
    }));
  }

  function renderList() {
    const requests = PaymentRequests.list();
    renderFilters(requests);
    const visible = requests.filter(({ status }) => filter === 'all' || status === filter);
    byId('review-empty').hidden = requests.length > 0;
    byId('review-none').hidden = requests.length === 0 || visible.length > 0;
    byId('review-items').replaceChildren(...visible.map((request) => {
      const button = createElement('button', { className: 'request-row', attributes: { type: 'button' } });
      if (request.reference === selectedReference) button.setAttribute('aria-current', 'true');
      button.append(
        createElement('strong', { text: request.reference }),
        createElement('span', { text: `${request.customer.organization}, plan ${request.subscription.planName}` }),
        createElement('span', { text: PaymentRequests.formatAmount(request.expectedAmount) }),
        PaymentRequests.createBadge(request.status),
      );
      button.addEventListener('click', () => select(request.reference));
      const item = createElement('li');
      item.append(button);
      return item;
    }));
  }

  /* ---------- Détail ---------- */

  async function renderProof(request) {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    const image = byId('review-image');
    const link = byId('review-open');
    const note = byId('review-proof-note');
    image.hidden = true;
    link.hidden = true;
    note.textContent = request.proof ? 'Chargement du justificatif…' : 'Le client n’a pas encore ajouté de justificatif.';
    if (!request.proof) return;

    const blob = await PaymentRequests.readFile(request.reference);
    if (selectedReference !== request.reference) return; // Une autre demande a été ouverte.
    note.textContent = blob
      ? `${request.proof.name}, ${PaymentRequests.typeLabel(request.proof.type)}, ${PaymentRequests.formatSize(request.proof.size)}`
      : `${request.proof.name} : ce navigateur n’a pas conservé le fichier.`;
    if (!blob) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(blob);
    link.href = previewUrl;
    link.hidden = false;
    if (blob.type.startsWith('image/')) {
      image.src = previewUrl;
      image.hidden = false;
    }
  }

  function renderAmountCheck({ expectedAmount, paidAmount }) {
    const node = byId('review-amount');
    const differs = PaymentRequests.amountsDiffer(expectedAmount, paidAmount);
    node.className = `amount-check${differs ? ' amount-check--warning' : ''}`;
    if (paidAmount === null) node.textContent = 'Le client n’a pas précisé le montant versé.';
    else if (differs === null) node.textContent = 'Comparaison impossible : le tarif du plan n’est pas défini.';
    else if (differs) node.textContent = `Écart de ${PaymentRequests.formatAmount(paidAmount - expectedAmount)} avec le montant attendu, confirmé par le client.`;
    else node.textContent = 'Le montant déclaré correspond au montant attendu.';
  }

  function renderLog(listId, entries) {
    byId(listId).replaceChildren(...entries.map(({ title, at }) => {
      const item = createElement('li');
      item.append(createElement('strong', { text: title }), createElement('span', { text: PaymentRequests.formatDateTime(at) }));
      return item;
    }));
  }

  function renderDecision(request) {
    const canDecide = PaymentRequests.canChangeTo(request, 'approved');
    decisionForm.hidden = !canDecide;
    byId('review-start').hidden = !canDecide || request.status === 'under_review';
    byId('review-reopen').hidden = canDecide || !PaymentRequests.canChangeTo(request, 'under_review');
    byId('review-waiting').hidden = request.status !== 'awaiting_payment';
    byId('review-answer').hidden = !request.customerMessage;
    byId('review-answer-text').textContent = [request.rejectionReason, request.customerMessage].filter(Boolean).join(' : ');
  }

  function renderDetail() {
    const request = selectedReference && PaymentRequests.find(selectedReference);
    byId('review-detail').hidden = !request;
    byId('review-placeholder').hidden = Boolean(request);
    if (!request) return;
    byId('review-reference').textContent = request.reference;
    byId('review-badge').replaceChildren(PaymentRequests.createBadge(request.status));
    byId('review-dates').textContent = request.submittedAt
      ? `Justificatif ajouté le ${PaymentRequests.formatDateTime(request.submittedAt)}`
      : `Demande créée le ${PaymentRequests.formatDateTime(request.createdAt)}`;
    const { describe } = PaymentRequests;
    fillSummary(byId('review-order'), describe.order(request));
    fillSummary(byId('review-payment'), describe.payment(request));
    fillSummary(byId('review-customer'), describe.customer(request));
    fillSummary(byId('review-instance'), describe.instance(request));
    renderAmountCheck(request);
    renderDecision(request);
    renderLog('review-history', request.history.map(({ status, at }) => ({ title: statuses[status].label, at })));
    renderLog('review-comments', request.reviewComments.map(({ text, at }) => ({ title: text, at })));
    renderProof(request);
  }

  function select(reference) {
    selectedReference = reference;
    decisionForm.reset();
    commentForm.reset();
    renderDecisionFields();
    renderList();
    renderDetail();
    byId('review-reference').focus();
  }

  /* ---------- Actions ---------- */

  const announce = (text) => { byId('review-live').textContent = text; };

  function applyStatus(status, changes) {
    // Relire la demande évite d’écraser une modification faite dans un autre onglet.
    const request = PaymentRequests.find(selectedReference);
    if (!request || !PaymentRequests.canChangeTo(request, status)) {
      announce('Cette demande a changé entre-temps. La page est à jour.');
    } else {
      PaymentRequests.changeStatus(request, status, changes);
      announce(`${selectedReference} : ${statuses[status].label}`);
    }
    decisionForm.reset();
    renderDecisionFields();
    renderList();
    renderDetail();
    byId('review-reference').focus();
  }

  function renderDecisionFields() {
    const decision = decisionForm.elements.decision.value;
    byId('reason-field').hidden = decision !== 'rejected';
    byId('decision-help').textContent = DECISIONS[decision].help;
    byId('decision-submit').textContent = DECISIONS[decision].submit;
    byId('message-required').hidden = decision === 'approved';
    [decisionForm.elements.reason, decisionForm.elements.customerMessage].forEach((field) => setFieldError(field, ''));
  }

  function handleDecision(event) {
    event.preventDefault();
    const { decision, reason, customerMessage } = decisionForm.elements;
    const status = decision.value;
    const message = customerMessage.value.trim();
    setFieldError(reason, status === 'rejected' && !reason.value ? 'Choisissez un motif de refus.' : '');
    setFieldError(customerMessage, status !== 'approved' && !message ? 'Écrivez une explication pour le client.' : '');
    const invalid = [reason, customerMessage].find((field) => field.hasAttribute('aria-invalid'));
    if (invalid) {
      invalid.focus();
      return;
    }
    applyStatus(status, { customerMessage: message, rejectionReason: status === 'rejected' ? reason.value : '' });
  }

  function handleComment(event) {
    event.preventDefault();
    const field = commentForm.elements.comment;
    const text = field.value.trim();
    setFieldError(field, text ? '' : 'Écrivez un commentaire.');
    const request = PaymentRequests.find(selectedReference);
    if (!text || !request) return;
    PaymentRequests.addComment(request, text);
    commentForm.reset();
    renderDetail();
    announce('Commentaire interne ajouté.');
  }

  async function handleClear() {
    const dialog = byId('clear-dialog');
    dialog.close();
    try {
      await PaymentRequests.clear();
      selectedReference = null;
      announce('Données de démonstration effacées.');
    } catch {
      announce('Les données n’ont pas pu être effacées.');
    }
    renderList();
    renderDetail();
  }

  /* ---------- Démarrage ---------- */

  decisionForm.elements.reason.append(new Option('Choisir un motif', ''), ...rejectionReasons.map((reason) => new Option(reason, reason)));
  decisionForm.addEventListener('change', (event) => { if (event.target.name === 'decision') renderDecisionFields(); });
  decisionForm.addEventListener('submit', handleDecision);
  commentForm.addEventListener('submit', handleComment);
  [decisionForm, commentForm].forEach((form) => form.addEventListener('input', ({ target }) => {
    if (target.hasAttribute('aria-invalid')) setFieldError(target, '');
  }));
  byId('review-start').addEventListener('click', () => applyStatus('under_review'));
  byId('review-reopen').addEventListener('click', () => applyStatus('under_review', { customerMessage: '', rejectionReason: '' }));
  byId('review-filter').addEventListener('change', (event) => {
    filter = event.target.value;
    renderList();
  });
  byId('clear-open').addEventListener('click', () => byId('clear-dialog').showModal());
  byId('clear-cancel').addEventListener('click', () => byId('clear-dialog').close());
  byId('clear-confirm').addEventListener('click', handleClear);
  PaymentRequests.onExternalChange(() => {
    renderList();
    renderDetail();
  });
  renderDecisionFields();
  renderList();
  renderDetail();
})();
