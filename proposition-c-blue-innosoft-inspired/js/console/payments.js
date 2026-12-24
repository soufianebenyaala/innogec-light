/* Instructions de paiement, envoi du justificatif et historique. */
(() => {
  'use strict';

  const { byId, createElement } = Dom;
  const { account } = Shell;
  const { notice, referenceHelp, bankDetails, methods } = PAYMENT_CONFIG;
  const form = byId('proof-form');
  let reference = new URLSearchParams(window.location.search).get('ref');
  let shownReference = null;

  const current = () => Requests.find(account, reference);

  /* Un même fichier (nom et taille) ne peut pas être envoyé deux fois pour une demande. */
  const upload = Upload.create(byId('proof-upload'), {
    id: 'proof-input',
    label: 'Justificatif de paiement, obligatoire',
    missingMessage: 'Ajoutez votre justificatif de paiement pour continuer.',
    isDuplicate: (file) => current().documents.some(({ type, name, size }) => type === 'payment_proof' && name === file.name && size === file.size),
  });

  /* ---------- Montant versé ---------- */

  const paidAmount = () => Format.parseAmount(form.elements.paidAmount.value);

  function differsFromExpected() {
    const expected = current().payment.amount;
    const paid = paidAmount();
    return expected !== null && paid > 0 && Math.round(expected * 100) !== Math.round(paid * 100);
  }

  function renderAmountWarning() {
    const differs = differsFromExpected();
    byId('amount-warning').hidden = !differs;
    if (differs) byId('amount-warning-text').textContent = `Vous indiquez ${Format.amount(paidAmount())}, alors que le montant à payer est de ${Format.amount(current().payment.amount)}. Corrigez le montant ou confirmez-le.`;
  }

  const validator = Validation.bind(form, {
    paymentDate(value, field) {
      if (field.validity.badInput) return 'Cette date est incomplète.';
      return value > Format.today() ? 'La date du paiement ne peut pas être dans le futur.' : '';
    },
    paidAmount: () => (Number.isNaN(paidAmount()) ? 'Indiquez un montant valide, par exemple 1200,50.' : ''),
    amountConfirmed: (value, field) => (differsFromExpected() && !field.checked ? 'Confirmez ce montant ou corrigez-le ci-dessus.' : ''),
  });

  /* ---------- Affichage ---------- */

  function renderInstructions(request) {
    const { payment } = request;
    const rows = [
      { label: 'Référence de paiement', value: payment.reference, help: referenceHelp, isKey: true },
      { label: 'Montant à payer', value: payment.amount === null ? null : Format.amount(payment.amount), placeholder: 'À confirmer avec notre équipe' },
      ...bankDetails,
    ];
    byId('payment-details').replaceChildren(...rows.map(({ label, value, placeholder, help, isKey }) => (
      createElement('div', { className: `bank-detail${isKey ? ' bank-detail--key' : ''}` },
        createElement('dt', { text: label }),
        createElement('dd', { text: value || placeholder || `[${label} à renseigner]`, className: value ? '' : 'is-placeholder' }),
        help && createElement('dd', { className: 'help', text: help }),
        value && createElement('dd', { className: 'bank-detail__action' }, Components.copyButton(label, value))))));
    byId('payment-notice').textContent = notice;
    byId('payment-extra').hidden = !payment.instructions;
    byId('payment-extra-text').textContent = payment.instructions;
    byId('payment-placeholder-note').hidden = !bankDetails.some(({ value }) => !value);
  }

  function renderHistory(request) {
    const { submissions } = request.payment;
    byId('payment-history').replaceChildren(submissions.length
      ? createElement('ul', { className: 'submission-list' }, ...[...submissions].reverse().map((submission) => {
        const document = request.documents.find(({ id }) => id === submission.documentId);
        const facts = createElement('dl', { className: 'summary' });
        Dom.fillSummary(facts, [
          ['Date du paiement', submission.date && Format.dayField(submission.date)],
          ['Moyen de paiement', methods.find(({ id }) => id === submission.method)?.label],
          ['Référence du virement', submission.transferReference],
          ['Titulaire du compte', submission.accountHolder],
          ['Montant versé', submission.paidAmount !== null && Format.amount(submission.paidAmount)],
          ['Commentaire', submission.comment],
          ['Motif du refus', submission.reason],
        ]);
        return createElement('li', {},
          createElement('p', { className: 'muted', text: `Envoyé le ${Format.dateTime(submission.at)}` }),
          Components.documentList([document], request), facts);
      }))
      : createElement('p', { className: 'muted', text: 'Aucun justificatif envoyé pour cette demande.' }));
  }

  function renderPicker(orders) {
    const picker = byId('payment-picker');
    picker.replaceChildren(...orders.map((order) => new Option(`${order.reference}, plan ${order.plan}`, order.reference)));
    picker.value = reference;
    byId('payment-picker-field').hidden = orders.length < 2;
  }

  function render() {
    const orders = Requests.orders(account);
    if (!orders.some((order) => order.reference === reference)) {
      reference = (orders.find(({ status }) => status === 'awaiting_payment') || orders[0])?.reference;
    }
    byId('payment-content').hidden = !reference;
    byId('payment-empty').hidden = Boolean(reference);
    if (!reference) {
      byId('payment-empty').replaceChildren(Components.emptyState('card', 'Aucun paiement à effectuer', 'Les instructions apparaissent ici dès que notre équipe a examiné votre demande.', { label: 'Voir mes demandes', href: 'requests.html' }));
      return;
    }
    const request = current();
    const canSubmit = Workflow.canPerform(request, 'submitProof');
    renderPicker(orders);
    byId('payment-status').replaceChildren(Components.paymentBadge(request), createElement('p', { text: Workflow.describeStatus(request).text }));
    const lastReason = Workflow.lastSubmission(request)?.reason;
    byId('payment-rejection').hidden = request.paymentStatus !== 'rejected';
    byId('payment-rejection-text').textContent = lastReason || '';
    renderInstructions(request);
    renderHistory(request);
    byId('proof-section').hidden = !canSubmit;
    if (shownReference !== reference) {
      form.reset();
      validator.clear();
      upload.clear();
      shownReference = reference;
    }
    renderAmountWarning();
  }

  /* ---------- Envoi ---------- */

  function submitProof() {
    const { elements } = form;
    const file = upload.file;
    return Requests.perform(reference, 'submitProof', {
      upload: file,
      payment: {
        method: elements.method.value,
        date: elements.paymentDate.value,
        transferReference: elements.transferReference.value.trim(),
        accountHolder: elements.accountHolder.value.trim(),
        paidAmount: paidAmount(),
        comment: elements.paymentComment.value.trim(),
      },
    });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const areFieldsValid = validator.validateAll(byId('proof-status'));
    if (!upload.validate() || !areFieldsValid) return;
    Components.dialog({
      title: 'Envoyer ce justificatif ?',
      text: `« ${upload.file.name} » sera joint à la demande ${reference}. Démonstration : le fichier reste dans ce navigateur, au plus 24 heures.`,
      confirmLabel: 'Confirmer l’envoi',
      async onConfirm() {
        await Shell.run(submitProof, 'Votre justificatif est enregistré. Il attend une vérification par notre équipe.');
        form.reset();
        upload.clear();
        byId('payment-heading').focus();
      },
    });
  });

  form.elements.paidAmount.addEventListener('input', () => {
    form.elements.amountConfirmed.checked = false; // Un nouveau montant demande une nouvelle confirmation.
    renderAmountWarning();
  });
  byId('payment-picker').addEventListener('change', (event) => {
    reference = event.target.value;
    render();
  });
  Dom.fillSelect(form.elements.method, methods.map(({ id, label }) => ({ value: id, label })));
  form.elements.paymentDate.max = Format.today();
  Shell.start({ render });
})();
