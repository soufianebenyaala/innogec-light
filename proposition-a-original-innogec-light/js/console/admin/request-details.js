/* Examen d’une demande par l’administration. */
(() => {
  'use strict';

  const { byId, createElement } = Dom;
  const { account } = Shell;
  const { actions } = WORKFLOW_CONFIG;
  const reference = new URLSearchParams(window.location.search).get('ref');
  let previewUrl = null;
  let previewId = null;

  /* ---------- Décisions ---------- */

  function openAction(id) {
    const action = actions[id];
    const request = Requests.find(account, reference);
    const fields = [];
    if (id === 'requestPayment') {
      const expected = Pricing.expectedAmount(request.planId);
      fields.push({
        id: 'amount', type: 'text', label: `Montant à payer (${INNOGEC_CONFIG.pricing.currency})`,
        value: expected === null ? '' : String(expected).replace('.', ','),
        help: 'Facultatif tant que les tarifs ne sont pas fixés. Vide, le client lit « À confirmer ».',
        validate: (value) => (Number.isNaN(Format.parseAmount(value)) ? 'Indiquez un montant valide, par exemple 1200,50.' : ''),
      });
    }
    if (action.reasons) fields.push({ id: 'reason', type: 'select', label: 'Motif du refus', options: action.reasons, required: true });
    fields.push({ id: 'message', type: 'textarea', label: action.message.label, required: action.message.required });

    Components.dialog({
      title: action.label,
      text: action.intro,
      fields,
      confirmLabel: action.label,
      danger: action.danger,
      onConfirm({ amount, reason, message }) {
        const details = { message: reason ? `${reason}. ${message}` : message };
        if (id === 'requestPayment') details.amount = Format.parseAmount(amount);
        return Shell.run(() => Requests.perform(reference, id, details), `${action.event}. Le client est notifié dans son espace.`);
      },
    });
  }

  function renderActions(request) {
    const available = Workflow.actionsFor(request, 'admin');
    const buttons = available.map((id) => {
      const { label, icon, primary, danger } = actions[id];
      const style = primary ? 'button--primary' : danger ? 'button--danger-outline' : 'button--outline';
      const button = createElement('button', { className: `button ${style}`, attributes: { type: 'button', 'data-action': id } }, Icons.create(icon), createElement('span', { text: label }));
      button.addEventListener('click', () => openAction(id));
      return button;
    });
    byId('admin-actions').replaceChildren(...buttons);
    const isWaiting = !available.some((id) => actions[id].primary);
    byId('admin-hint').textContent = {
      awaiting_payment: 'La suite dépend du client : il doit envoyer son justificatif de paiement.',
      info_requested: 'La suite dépend du client : il doit répondre à votre demande.',
      completed: 'Cette demande est terminée. Aucune action n’est possible.',
      rejected: 'Cette demande est refusée. Aucune action n’est possible.',
    }[request.status] || '';
    byId('admin-hint').hidden = !isWaiting;
  }

  /* ---------- Paiement et justificatif ---------- */

  function renderPayment(request) {
    const { payment } = request;
    const submission = Workflow.lastSubmission(request);
    byId('admin-payment-badge').replaceChildren(Components.paymentBadge(request));
    Dom.fillSummary(byId('admin-payment'), [
      ['Référence de paiement', payment.reference],
      ['Montant demandé', payment.requestedAt ? Format.amount(payment.amount) : 'Paiement pas encore demandé'],
      ['Envoyé le', submission && Format.dateTime(submission.at)],
      ['Date du paiement', submission?.date && Format.dayField(submission.date)],
      ['Moyen de paiement', submission && PAYMENT_CONFIG.methods.find(({ id }) => id === submission.method)?.label],
      ['Référence du virement', submission?.transferReference],
      ['Titulaire du compte', submission?.accountHolder],
      ['Montant déclaré', submission && (submission.paidAmount === null ? 'Non précisé' : Format.amount(submission.paidAmount))],
      ['Commentaire du client', submission?.comment],
      ['Motif du dernier refus', submission?.reason],
    ]);
    const hasGap = Boolean(submission) && payment.amount !== null && submission.paidAmount !== null && Math.round(payment.amount * 100) !== Math.round(submission.paidAmount * 100);
    byId('amount-gap').hidden = !hasGap;
  }

  async function renderProof(request) {
    const submission = Workflow.lastSubmission(request);
    const proof = submission && request.documents.find(({ id }) => id === submission.documentId);
    byId('proof-meta').textContent = proof
      ? `${proof.name}, ${Upload.typeLabel(proof.mime)}, ${Format.size(proof.size)}`
      : 'Le client n’a pas encore envoyé de justificatif.';
    if (previewId === (proof?.id ?? null)) return;
    previewId = proof?.id ?? null;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    const blob = proof ? await Files.get(proof.id) : null;
    if (previewId !== (proof?.id ?? null)) return; // Un autre justificatif est arrivé entre-temps.
    if (blob) previewUrl = URL.createObjectURL(blob);

    const isImage = Boolean(blob) && blob.type.startsWith('image/');
    byId('proof-image').hidden = !isImage;
    if (isImage) byId('proof-image').src = previewUrl;
    byId('proof-open').hidden = !blob;
    if (blob) byId('proof-open').href = previewUrl;
    byId('proof-unavailable').hidden = !proof || Boolean(blob);
    byId('proof-unavailable').textContent = proof?.isSample
      ? 'Donnée fictive de démonstration : aucun fichier n’est joint.'
      : 'Le fichier n’est plus disponible dans ce navigateur. Le client doit l’envoyer à nouveau dans cette démonstration.';
  }

  /* ---------- Commentaires ---------- */

  function renderInternalComments(request) {
    byId('internal-comments').replaceChildren(...(request.internalComments.length
      ? request.internalComments.map(({ text, at }) => createElement('li', {}, createElement('p', { text }), createElement('span', { className: 'muted', text: Format.dateTime(at) })))
      : [createElement('li', { className: 'muted', text: 'Aucun commentaire interne.' })]));
  }

  function bindComment(formId, fieldId, save, message) {
    byId(formId).addEventListener('submit', async (event) => {
      event.preventDefault();
      const field = byId(fieldId);
      const text = field.value.trim();
      Dom.setFieldError(field, text ? '' : 'Écrivez votre commentaire avant de l’ajouter.');
      if (!text) {
        field.focus();
        return;
      }
      await Shell.run(() => save(text), message);
      field.value = '';
    });
  }

  function render() {
    const request = Requests.find(account, reference);
    byId('request-missing').hidden = Boolean(request);
    byId('request-content').hidden = !request;
    if (!request) {
      byId('request-missing').replaceChildren(Components.emptyState('search', 'Demande introuvable', 'Cette référence n’existe pas.', { label: 'Voir les demandes', href: 'requests.html' }));
      return;
    }
    document.title = `Demande ${request.reference}, administration Innogec Light`;
    byId('request-title').textContent = `Demande ${request.reference}`;
    byId('request-subtitle').textContent = `${request.organizationName}, plan ${request.plan}, envoyée le ${Format.date(request.submittedAt)}`;
    byId('request-badge').replaceChildren(Components.statusBadge(request));
    renderActions(request);
    renderPayment(request);
    renderProof(request);
    byId('request-tracker').replaceChildren(Components.tracker(request));
    byId('request-timeline').replaceChildren(Components.timeline(request));
    byId('request-conversation').replaceChildren(Components.conversation(request, 'admin'));
    byId('request-cards').replaceChildren(...Components.detailCards(request, ['organization', 'contact', 'subscription', 'configuration', 'message']));
    byId('request-documents').replaceChildren(Components.documentList(
      Requests.documentsOf(request).filter(({ type }) => type !== 'instructions'), request));
    renderInternalComments(request);
  }

  bindComment('comment-form', 'comment', (text) => Requests.addComment(reference, { by: 'admin', text }), 'Message ajouté. Le client est notifié dans son espace.');
  bindComment('internal-form', 'internal', (text) => Requests.addInternalComment(reference, text), 'Commentaire interne ajouté.');
  Shell.start({ render });
})();
