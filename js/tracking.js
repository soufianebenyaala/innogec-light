/* Page de suivi : le client y voit le statut et la réponse de l’équipe. */
(() => {
  'use strict';

  const { byId, createElement, fillSummary } = Dom;
  const reference = new URLSearchParams(window.location.search).get('ref');

  const trackingUrl = (value) => `suivi.html?ref=${encodeURIComponent(value)}`;

  function renderHistory(request) {
    byId('tracking-history').replaceChildren(...request.history.map(({ status, at }) => {
      const item = createElement('li');
      item.append(
        createElement('strong', { text: PAYMENT_CONFIG.statuses[status].label }),
        createElement('span', { text: PaymentRequests.formatDateTime(at) }),
      );
      return item;
    }));
  }

  function renderRequest(request) {
    byId('tracking-reference').textContent = request.reference;
    byId('tracking-badge').replaceChildren(PaymentRequests.createBadge(request.status));
    byId('tracking-text').textContent = PAYMENT_CONFIG.statuses[request.status].customerText;
    byId('tracking-message').hidden = !request.customerMessage;
    byId('tracking-message-text').textContent = request.customerMessage;
    const action = byId('tracking-action');
    action.hidden = !PaymentRequests.canSubmitProof(request);
    action.textContent = request.status === 'awaiting_payment' ? 'Reprendre le paiement' : 'Envoyer un nouveau justificatif';
    action.href = `index.html?paiement=${encodeURIComponent(request.reference)}#demande`;
    fillSummary(byId('tracking-order'), PaymentRequests.describe.order(request));
    renderHistory(request);
  }

  function renderList() {
    const requests = PaymentRequests.list();
    byId('tracking-empty').hidden = requests.length > 0;
    byId('tracking-items').replaceChildren(...requests.map((request) => {
      const link = createElement('a', { className: 'request-row', attributes: { href: trackingUrl(request.reference) } });
      link.append(
        createElement('strong', { text: request.reference }),
        createElement('span', { text: `${request.customer.organization}, plan ${request.subscription.planName}` }),
        PaymentRequests.createBadge(request.status),
      );
      const item = createElement('li');
      item.append(link);
      return item;
    }));
  }

  function render() {
    const request = reference && PaymentRequests.find(reference);
    byId('tracking-detail').hidden = !request;
    byId('tracking-list').hidden = Boolean(request);
    byId('tracking-unknown').hidden = !reference || Boolean(request);
    if (request) renderRequest(request);
    else renderList();
  }

  PaymentRequests.onExternalChange(render);
  render();
})();
