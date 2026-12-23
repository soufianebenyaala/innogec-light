/*
 * Parcours client du paiement : instructions, justificatif, vérification, confirmation.
 * main.js l’ouvre avec PaymentFlow.start(order) quand le formulaire est valide.
 */
const PaymentFlow = (() => {
  const { byId, createElement, fillSummary, setFieldError } = Dom;
  const form = byId('payment-form');
  const reviewForm = byId('payment-review-form');
  const PANELS = ['payment-step', 'payment-review', 'payment-done'];

  let request = null;
  let isResumed = false;
  let payment = null; // Informations validées, en attente de confirmation finale.

  const currentMethod = () => PAYMENT_CONFIG.methods.find(({ id }) => id === form.elements.paymentMethod.value);

  /* ---------- Étapes ---------- */

  function renderProgress(step) {
    [...byId('checkout-steps').children].forEach((item, index) => {
      item.classList.toggle('is-done', index < step);
      item.classList.toggle('is-current', index === step);
      if (index === step) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
  }

  function hide() {
    PANELS.forEach((id) => { byId(id).hidden = true; });
    renderProgress(0);
  }

  function showPanel(id) {
    byId('request-layout').hidden = true;
    byId('request-success').hidden = true;
    byId('checkout-steps').hidden = false;
    PANELS.forEach((panel) => { byId(panel).hidden = panel !== id; });
    renderProgress(PANELS.indexOf(id) + 1);
    byId('demande').scrollIntoView();
    byId(`${id}-title`).focus({ preventScroll: true });
  }

  /* ---------- Instructions de paiement ---------- */

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Presse-papiers indisponible (page servie sans HTTPS) : ancienne méthode.
      const area = createElement('textarea', { className: 'visually-hidden' });
      area.value = text;
      document.body.append(area);
      area.select();
      const isCopied = document.execCommand('copy');
      area.remove();
      return isCopied;
    }
  }

  function createDetail({ label, value, isPending }) {
    const row = createElement('div', { className: 'bank-detail' });
    const text = value || `[${label} à renseigner]`;
    const button = createElement('button', {
      className: 'copy-button', text: 'Copier', attributes: { type: 'button', 'aria-label': `Copier : ${label}` },
    });
    button.addEventListener('click', async () => {
      const isCopied = await copyText(text);
      button.focus();
      button.textContent = isCopied ? 'Copié' : 'Échec';
      byId('copy-status').textContent = isCopied ? `${label} : copié` : `${label} : copie impossible`;
      setTimeout(() => { button.textContent = 'Copier'; }, 1800);
    });
    const content = createElement('div');
    content.append(
      createElement('dt', { text: label }),
      createElement('dd', { text, className: value && !isPending ? '' : 'is-placeholder' }),
    );
    row.append(content, button);
    return row;
  }

  function renderInstructions() {
    const method = currentMethod();
    const amount = { label: 'Montant à payer', value: PaymentRequests.formatAmount(request.expectedAmount), isPending: request.expectedAmount === null };
    byId('payment-details').replaceChildren(...[
      ...method.details,
      { label: 'Référence de paiement', value: request.reference },
      amount,
    ].map(createDetail));
    byId('payment-notice').textContent = method.notice;
    byId('payment-placeholder-note').hidden = !method.details.some(({ value }) => !value);
  }

  function createMethodChoice(method) {
    const label = createElement('label', { className: 'method' });
    const text = createElement('span');
    text.append(createElement('strong', { text: method.label }), createElement('small', { text: method.description }));
    label.append(createElement('input', { attributes: { type: 'radio', name: 'paymentMethod', value: method.id } }), text);
    return label;
  }

  /* ---------- Montant versé ---------- */

  /* Accepte « 1 200,50 », « 1200.50 » ou « 1200,50 € ». NaN si illisible, null si vide. */
  function parseAmount(text) {
    const cleaned = text.replace(/[\s\u00a0\u202f€]/g, '').replace(',', '.');
    if (!cleaned) return null;
    return /^\d{1,9}(\.\d{1,2})?$/.test(cleaned) ? Number(cleaned) : NaN;
  }

  const paidAmount = () => parseAmount(form.elements.paidAmount.value);

  function renderAmountWarning() {
    const paid = paidAmount();
    const differs = paid > 0 && PaymentRequests.amountsDiffer(request.expectedAmount, paid) === true;
    byId('amount-warning').hidden = !differs;
    form.elements.amountConfirmed.disabled = !differs;
    if (!differs) return;
    byId('amount-warning-text').textContent = `Vous indiquez ${PaymentRequests.formatAmount(paid)}, alors que le montant à payer est de ${PaymentRequests.formatAmount(request.expectedAmount)}. Corrigez le montant ou confirmez-le.`;
  }

  /* ---------- Validation ---------- */

  function todayIso() {
    const now = new Date();
    return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
  }

  const VALIDATORS = {
    paymentDate(field) {
      if (field.validity.badInput) return 'Cette date est incomplète.';
      return field.value > todayIso() ? 'La date du paiement ne peut pas être dans le futur.' : '';
    },
    paidAmount() {
      const paid = paidAmount();
      return Number.isNaN(paid) || paid === 0 ? 'Indiquez un montant valide, par exemple 1200,50.' : '';
    },
    amountConfirmed: (field) => (field.disabled || field.checked ? '' : 'Confirmez ce montant ou corrigez-le ci-dessus.'),
  };

  function validateField(name) {
    const field = form.elements[name];
    const message = VALIDATORS[name](field);
    setFieldError(field, message);
    return !message;
  }

  function handleContinue(event) {
    event.preventDefault();
    const invalid = Object.keys(VALIDATORS).filter((name) => !validateField(name)).map((name) => form.elements[name]);
    if (!ProofUpload.validate()) invalid.unshift(byId('proof-input'));
    byId('payment-status').textContent = invalid.length ? 'Vérifiez les points signalés avant de continuer.' : '';
    if (invalid.length) {
      invalid[0].focus();
      return;
    }
    payment = {
      paymentMethod: form.elements.paymentMethod.value,
      paymentDate: form.elements.paymentDate.value,
      transferReference: form.elements.transferReference.value.trim(),
      accountHolder: form.elements.accountHolder.value.trim(),
      paidAmount: paidAmount(),
    };
    showReview();
  }

  /* ---------- Vérification et envoi ---------- */

  function showReview() {
    const { blob, name } = ProofUpload.file;
    const draft = { ...request, ...payment, proof: { name, size: blob.size, type: blob.type } };
    const { describe } = PaymentRequests;
    fillSummary(byId('review-customer'), describe.customer(draft));
    fillSummary(byId('review-instance'), describe.instance(draft));
    fillSummary(byId('review-order'), describe.order(draft).slice(1));
    fillSummary(byId('review-payment'), describe.payment(draft));
    reviewForm.reset();
    setFieldError(reviewForm.elements.accuracy, '');
    byId('review-status').textContent = '';
    showPanel('payment-review');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const { accuracy } = reviewForm.elements;
    setFieldError(accuracy, accuracy.checked ? '' : 'Cette confirmation est nécessaire pour continuer.');
    if (!accuracy.checked) {
      accuracy.focus();
      return;
    }
    const button = byId('payment-submit');
    button.disabled = true;
    try {
      // Démonstration : l’envoi réel au serveur se branche ici.
      request = await PaymentRequests.submitProof(request, payment, ProofUpload.file);
      showDone();
      ProofUpload.clear();
    } catch {
      byId('review-status').textContent = 'La demande n’a pas pu être enregistrée dans ce navigateur. Vérifiez que le stockage local est autorisé, puis réessayez.';
    } finally {
      button.disabled = false;
    }
  }

  function showDone() {
    byId('done-reference').textContent = request.reference;
    byId('done-badge').replaceChildren(PaymentRequests.createBadge(request.status));
    byId('done-text').textContent = PAYMENT_CONFIG.confirmation[PAYMENT_CONFIG.demoMode ? 'demo' : 'live'];
    byId('done-text').classList.toggle('notice', PAYMENT_CONFIG.demoMode);
    byId('done-review-link').hidden = !PAYMENT_CONFIG.demoMode;
    byId('done-tracking').href = `suivi.html?ref=${encodeURIComponent(request.reference)}`;
    showPanel('payment-done');
  }

  /* ---------- Ouverture ---------- */

  function open() {
    form.reset();
    form.elements.paymentMethod.value = request.paymentMethod;
    form.elements.paymentDate.max = todayIso();
    form.querySelectorAll('[aria-invalid]').forEach((field) => setFieldError(field, ''));
    byId('payment-status').textContent = '';
    ProofUpload.clear();
    fillSummary(byId('order-summary'), PaymentRequests.describe.order(request));
    byId('payment-back').hidden = isResumed;
    byId('payment-later').href = `suivi.html?ref=${encodeURIComponent(request.reference)}`;
    renderInstructions();
    renderAmountWarning();
    showPanel('payment-step');
  }

  function start(order) {
    const isPending = !isResumed && request && PaymentRequests.find(request.reference)?.status === 'awaiting_payment';
    request = PaymentRequests.createOrUpdate(order, isPending ? request : null);
    isResumed = false;
    open();
  }

  /* Reprend une demande enregistrée : index.html?paiement=REFERENCE */
  function resumeFromUrl() {
    const reference = new URLSearchParams(window.location.search).get('paiement');
    const saved = reference && PaymentRequests.find(reference);
    if (!saved || !PaymentRequests.canSubmitProof(saved)) return;
    request = saved;
    isResumed = true;
    open();
  }

  function init({ onBack }) {
    byId('payment-methods').append(...PAYMENT_CONFIG.methods.map(createMethodChoice));
    ProofUpload.init(() => { byId('payment-status').textContent = ''; });
    byId('payment-methods').addEventListener('change', renderInstructions);
    form.elements.paidAmount.addEventListener('input', () => {
      form.elements.amountConfirmed.checked = false; // Un nouveau montant demande une nouvelle confirmation.
      setFieldError(form.elements.amountConfirmed, '');
      renderAmountWarning();
    });
    Object.keys(VALIDATORS).forEach((name) => form.elements[name].addEventListener('change', () => validateField(name)));
    form.addEventListener('input', () => { byId('payment-status').textContent = ''; });
    form.addEventListener('submit', handleContinue);
    reviewForm.addEventListener('submit', handleSubmit);
    byId('payment-back').addEventListener('click', onBack);
    byId('review-back').addEventListener('click', () => showPanel('payment-step'));
    resumeFromUrl();
  }

  return { init, start, hide };
})();
