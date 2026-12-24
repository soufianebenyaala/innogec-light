/* Tableau de bord de l’administration. */
(() => {
  'use strict';

  const { byId, createElement } = Dom;
  const RECENT_COUNT = 8;

  /* Chaque compteur ouvre la liste avec le filtre correspondant. */
  const COUNTERS = [
    { label: 'Demandes au total', icon: 'requests', statuses: null },
    { label: 'À examiner', icon: 'send', statuses: ['submitted'], isWork: true },
    { label: 'En attente de paiement', icon: 'card', statuses: ['awaiting_payment'] },
    { label: 'Justificatifs à vérifier', icon: 'file', statuses: ['proof_submitted', 'payment_under_verification'], isWork: true },
    { label: 'Informations demandées', icon: 'message', statuses: ['info_requested'] },
    { label: 'Approuvées ou terminées', icon: 'shield', statuses: ['approved', 'completed'] },
    { label: 'Refusées', icon: 'close', statuses: ['rejected'] },
  ];

  const countIn = (requests, statuses) => requests.filter(({ status }) => !statuses || statuses.includes(status)).length;
  const listUrl = (statuses) => `requests.html${statuses ? `?statut=${statuses.join('.')}` : ''}`;

  function renderCounters(requests) {
    byId('admin-counters').replaceChildren(...COUNTERS.map(({ label, icon, statuses, isWork }) => {
      const count = countIn(requests, statuses);
      return createElement('li', {}, createElement('a', { className: `stat${isWork && count ? ' stat--work' : ''}`, attributes: { href: listUrl(statuses) } },
        Icons.create(icon), createElement('span', { className: 'stat__value', text: String(count) }), createElement('span', { className: 'stat__label', text: label })));
    }));
  }

  /* Répartition par statut : une seule teinte, valeur écrite à côté de chaque barre. */
  function renderBreakdown(requests) {
    const statuses = Object.entries(WORKFLOW_CONFIG.statuses).filter(([id]) => id !== 'draft');
    const max = Math.max(1, ...statuses.map(([id]) => countIn(requests, [id])));
    byId('admin-breakdown').replaceChildren(...statuses.map(([id, { label }]) => {
      const count = countIn(requests, [id]);
      const bar = createElement('span', { className: 'bar' }, createElement('span', { className: 'bar__fill' }));
      bar.firstChild.style.width = `${(count / max) * 100}%`;
      return createElement('li', {}, createElement('a', { attributes: { href: listUrl([id]), title: `${label} : ${Format.plural(count, 'demande')}` } },
        createElement('span', { className: 'breakdown__label', text: label }), bar, createElement('strong', { text: String(count) })));
    }));
  }

  function renderQueue(requests) {
    const queue = requests.filter(({ status }) => ['submitted', 'proof_submitted', 'payment_under_verification', 'payment_approved', 'approved'].includes(status));
    byId('admin-queue').replaceChildren(...(queue.length ? queue.map((request) => {
      const [main] = Workflow.actionsFor(request, 'admin').filter((id) => WORKFLOW_CONFIG.actions[id].primary);
      return createElement('li', {},
        createElement('div', {},
          Components.link(`${request.reference}, ${request.organizationName}`, `request-details.html?ref=${request.reference}`),
          createElement('span', { className: 'muted', text: `Prochaine action : ${WORKFLOW_CONFIG.actions[main].label.toLowerCase()}` })),
        Components.statusBadge(request));
    }) : [createElement('li', { className: 'muted', text: 'Aucune demande n’attend votre intervention.' })]));
  }

  function renderActivity(requests) {
    const events = requests.flatMap((request) => request.timeline.map((event) => ({ ...event, request })))
      .sort((a, b) => b.at.localeCompare(a.at)).slice(0, RECENT_COUNT);
    byId('admin-activity').replaceChildren(...events.map(({ label, at, by, status, request }) => (
      createElement('li', { className: `timeline__item tone-${WORKFLOW_CONFIG.statuses[status].tone}` },
        createElement('strong', { text: label }),
        Components.link(`${request.reference}, ${request.organizationName}`, `request-details.html?ref=${request.reference}`),
        createElement('span', { text: `${Format.dateTime(at)}, ${by === 'admin' ? 'équipe' : 'client'}` })))));
  }

  Shell.start({
    render() {
      const requests = Requests.list(Shell.account);
      renderCounters(requests);
      renderQueue(requests);
      renderBreakdown(requests);
      renderActivity(requests);
    },
  });
})();
