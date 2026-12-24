/* Tableau de bord du client. */
(() => {
  'use strict';

  const { byId, createElement } = Dom;
  const { account } = Shell;
  const CLOSED = ['completed', 'rejected'];

  /* Demande mise en avant : la dernière qui avance encore, sinon la plus récente. */
  const pickCurrent = (requests) => requests.find(({ status }) => !CLOSED.includes(status)) || requests[0];

  function nextAction(request) {
    const details = `request-details.html?ref=${request.reference}`;
    if (request.status === 'draft') return { label: 'Compléter le brouillon', href: `../index.html?brouillon=${request.reference}#demande` };
    if (request.status === 'awaiting_payment') return { label: 'Voir les instructions de paiement', href: `payments.html?ref=${request.reference}` };
    if (request.status === 'info_requested') return { label: 'Répondre à la demande', href: `${details}#echanges` };
    return null;
  }

  function renderCurrent(request) {
    const status = Workflow.describeStatus(request);
    const facts = createElement('dl', { className: 'facts' });
    Dom.fillSummary(facts, [
      ['Plan', request.plan],
      ['Essais', String(request.trialsCount)],
      ['Utilisateurs', String(request.usersCount)],
      ['Mise à jour', Format.date(request.updatedAt)],
    ]);
    byId('current-request').replaceChildren(
      createElement('div', { className: 'current__head' },
        createElement('h2', { text: `Demande ${request.reference}` }),
        Components.statusBadge(request)),
      createElement('p', { className: 'current__text', text: status.text }),
      facts,
      Components.tracker(request),
      Components.link('Voir le détail', `request-details.html?ref=${request.reference}`));
  }

  function renderNextSteps(requests) {
    const open = requests.filter(({ status }) => !CLOSED.includes(status));
    const items = open.map((request) => {
      const action = nextAction(request);
      return createElement('li', { className: action ? 'step step--todo' : 'step' },
        Icons.create(action ? 'alert' : 'clock'),
        createElement('div', {},
          createElement('strong', { text: action ? 'À faire de votre côté' : 'Côté équipe Innogec Light' }),
          createElement('p', { text: Workflow.describeStatus(request).next }),
          createElement('span', { className: 'muted', text: request.reference }),
          action && Components.link(action.label, action.href, 'button button--primary')));
    });
    byId('next-steps').replaceChildren(...(items.length ? items : [
      createElement('li', { className: 'step' }, Icons.create('check'), createElement('div', {},
        createElement('strong', { text: 'Rien à faire pour le moment' }),
        createElement('p', { text: 'Vous n’avez aucune demande en cours.' }))),
    ]));
  }

  function renderCards(requests) {
    const orders = Requests.orders(account);
    const documents = requests.flatMap(Requests.documentsOf);
    const unread = Requests.notifications(account).filter(({ read }) => !read).length;
    const toPay = requests.filter(({ status }) => status === 'awaiting_payment').length;
    const cards = [
      { icon: 'requests', label: 'Demandes en cours', value: requests.filter(({ status }) => !CLOSED.includes(status)).length, href: 'requests.html' },
      { icon: 'orders', label: 'Commandes', value: orders.length, href: 'orders.html' },
      { icon: 'card', label: 'Paiements à effectuer', value: toPay, href: 'payments.html' },
      { icon: 'file', label: 'Documents', value: documents.length, href: 'documents.html' },
      { icon: 'bell', label: 'Notifications non lues', value: unread, href: 'notifications.html' },
    ];
    byId('dashboard-cards').replaceChildren(...cards.map(({ icon, label, value, href }) => (
      createElement('li', {}, createElement('a', { className: 'stat', attributes: { href } },
        Icons.create(icon), createElement('span', { className: 'stat__value', text: String(value) }), createElement('span', { className: 'stat__label', text: label }))))));
  }

  Shell.start({
    render() {
      const requests = Requests.list(account);
      const profile = Requests.profile(account);
      byId('welcome').textContent = `Bonjour ${profile.fullName}`;
      byId('welcome-organization').textContent = profile.organization;
      renderCards(requests);
      renderNextSteps(requests);
      if (requests.length) renderCurrent(pickCurrent(requests));
      else byId('current-request').replaceChildren(Components.emptyState('requests', 'Aucune demande', 'Configurez votre abonnement pour commencer.', { label: 'Choisir un plan', href: '../index.html#tarifs' }));
    },
  });
})();
