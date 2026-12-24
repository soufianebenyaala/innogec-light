/*
 * Règles métier des demandes. Ces fonctions modifient l’état reçu en paramètre
 * et ne connaissent ni l’affichage ni le stockage (voir store.js et requests.js).
 */
const Workflow = (() => {
  const { actions, statuses } = WORKFLOW_CONFIG;

  const newId = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

  const find = (state, reference) => state.requests.find((request) => request.reference === reference);

  /* Seul endroit où une référence de demande est créée. */
  function nextReference(state) {
    state.sequence += 1;
    return `${WORKFLOW_CONFIG.referencePrefix}-${new Date().getFullYear()}-${String(state.sequence).padStart(4, '0')}`;
  }

  function addEvent(request, type, { at, by, label, message = '' }) {
    request.timeline.push({
      id: newId('event'), type, label, at, by, message, status: request.status, paymentStatus: request.paymentStatus,
    });
    request.updatedAt = at;
  }

  function notify(state, request, { title, text }, { at, message }) {
    if (!request.customerId) return;
    state.notifications.push({
      id: newId('notification'),
      customerId: request.customerId,
      reference: request.reference,
      title,
      message: message ? `${text} Message : « ${message} »` : text,
      at,
      read: false,
    });
  }

  /* order : { volumes: { trials, users }, form: { … valeurs du formulaire } } */
  function applyOrder(request, order) {
    const plan = Pricing.recommend(order.volumes);
    Object.assign(request, {
      organizationName: order.form.organization,
      planId: plan.id,
      plan: plan.name,
      trialsCount: order.volumes.trials,
      usersCount: order.volumes.users,
      form: order.form,
    });
  }

  function create(state, order, { customerId = null, at = new Date().toISOString() } = {}) {
    const reference = nextReference(state);
    const request = {
      id: newId('request'),
      reference,
      customerId,
      status: 'draft',
      paymentStatus: 'not_requested',
      resume: null,
      createdAt: at,
      submittedAt: null,
      updatedAt: at,
      payment: { reference: `${PAYMENT_CONFIG.referencePrefix}-${reference}`, amount: null, instructions: '', requestedAt: null, submissions: [] },
      timeline: [],
      comments: [],
      internalComments: [],
      documents: [],
    };
    applyOrder(request, order);
    state.requests.push(request);
    addEvent(request, 'create', { at, by: 'customer', label: 'Demande créée' });
    return request;
  }

  const canPerform = (request, actionId) => actions[actionId].from.includes(request.status);
  const actionsFor = (request, role) => Object.keys(actions).filter((id) => actions[id].by === role && canPerform(request, id));

  const lastSubmission = (request) => request.payment.submissions.at(-1);

  function addDocument(request, file, { type, at, status, by }) {
    const document = { id: file.id, type, name: file.name, mime: file.mime, size: file.size, at, status, by, isSample: Boolean(file.isSample) };
    request.documents.push(document);
    return document;
  }

  function setProofStatus(request, status, reason = '') {
    const submission = lastSubmission(request);
    if (!submission) return;
    submission.reason = reason;
    const document = request.documents.find(({ id }) => id === submission.documentId);
    if (document) document.status = status;
  }

  /* Effets propres à certaines actions, en plus du changement de statut. */
  const EFFECTS = {
    submit(request, { at }) { request.submittedAt = at; },
    requestPayment(request, { at, amount = null, message }) {
      Object.assign(request.payment, { amount, instructions: message, requestedAt: at });
    },
    submitProof(request, { at, payment, file }) {
      const document = addDocument(request, file, { type: 'payment_proof', at, status: 'received', by: 'customer' });
      request.payment.submissions.push({ ...payment, at, documentId: document.id, reason: '' });
    },
    confirmProof(request) { setProofStatus(request, 'under_verification'); },
    reopenPayment(request) { setProofStatus(request, 'under_verification'); },
    approvePayment(request) { setProofStatus(request, 'accepted'); },
    rejectPayment(request, { message }) { setProofStatus(request, 'rejected', message); },
    requestInfo(request) {
      request.resume = { status: request.status, paymentStatus: request.paymentStatus };
      if (['proof_submitted', 'under_verification'].includes(request.paymentStatus)) request.paymentStatus = 'info_requested';
    },
    answerInfo(request, { at, file, message }) {
      if (file) addDocument(request, file, { type: 'additional', at, status: 'received', by: 'customer' });
      if (message) request.comments.push({ id: newId('comment'), by: 'customer', text: message, at });
    },
  };

  function perform(state, reference, actionId, details = {}) {
    const request = find(state, reference);
    const action = actions[actionId];
    if (!request || !canPerform(request, actionId)) {
      throw new Error('Cette action n’est plus possible : le statut de la demande a changé.');
    }
    if (action.message?.required && !details.message) throw new Error('Un message est nécessaire pour cette action.');
    const context = { at: new Date().toISOString(), message: '', ...details };

    EFFECTS[actionId]?.(request, context);
    if (action.resume) {
      Object.assign(request, request.resume, { resume: null });
    } else {
      request.status = action.to;
      if (action.payment) request.paymentStatus = action.payment;
      if (action.to === 'rejected') request.resume = null;
    }
    addEvent(request, actionId, { at: context.at, by: action.by, label: action.event, message: action.by === 'admin' ? context.message : '' });
    if (action.notify) notify(state, request, action.notify, { at: context.at, message: action.by === 'admin' ? context.message : '' });
    return request;
  }

  /* Commentaire visible par le client et l’administrateur. */
  function addComment(state, reference, { by, text, at = new Date().toISOString() }) {
    const request = find(state, reference);
    request.comments.push({ id: newId('comment'), by, text, at });
    request.updatedAt = at;
    if (by === 'admin') notify(state, request, { title: 'Nouveau message de notre équipe', text: 'Une réponse vous attend.' }, { at, message: text });
  }

  /* Commentaire réservé à l’administration : ni événement client, ni notification. */
  function addInternalComment(state, reference, { text, at = new Date().toISOString() }) {
    find(state, reference).internalComments.push({ id: newId('comment'), text, at });
  }

  /* Échanges visibles par le client : commentaires et messages joints aux décisions. */
  function conversation(request) {
    const decisions = request.timeline.filter(({ message }) => message)
      .map(({ by, message, at, label }) => ({ by, text: message, at, context: label }));
    return [...request.comments, ...decisions].sort((a, b) => a.at.localeCompare(b.at));
  }

  /* Statut affiché, en tenant compte d’un paiement refusé. */
  function describeStatus(request) {
    const isPaymentRejected = request.status === 'awaiting_payment' && request.paymentStatus === 'rejected';
    return { ...statuses[request.status], ...(isPaymentRejected ? WORKFLOW_CONFIG.paymentRejected : {}) };
  }

  /* Étapes franchies d’après l’historique réel, sans anticiper les suivantes. */
  function progress(request) {
    const current = request.status === 'info_requested' ? request.resume.status : request.status;
    const position = WORKFLOW_CONFIG.milestones.findIndex(({ reachedAt }) => reachedAt.includes(current));
    const reached = (milestone) => request.timeline.findLast(({ status }) => milestone.reachedAt.includes(status));
    if (request.status === 'rejected') {
      return WORKFLOW_CONFIG.milestones.map((milestone) => ({ label: milestone.label, state: reached(milestone) ? 'done' : 'stopped', at: reached(milestone)?.at }));
    }
    return WORKFLOW_CONFIG.milestones.map((milestone, index) => {
      const isLast = index === WORKFLOW_CONFIG.milestones.length - 1;
      const state = index < position || (index === position && isLast) ? 'done' : index === position ? 'current' : 'todo';
      return { label: milestone.label, state, at: state === 'todo' ? null : reached(milestone)?.at };
    });
  }

  return {
    newId, find, create, applyOrder, perform, canPerform, actionsFor, addComment, addInternalComment, addEvent,
    lastSubmission, conversation, describeStatus, progress,
  };
})();
