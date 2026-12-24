/* Liste des demandes : recherche et filtres. */
(() => {
  'use strict';

  const { byId, createElement } = Dom;
  const form = byId('filters');
  const { statuses, paymentStatuses } = WORKFLOW_CONFIG;
  const detailUrl = (reference) => `request-details.html?ref=${reference}`;

  const COLUMNS = [
    { label: 'Référence', cell: ({ reference }) => Components.link(reference, detailUrl(reference)) },
    { label: 'Organisation', cell: ({ organizationName }) => organizationName },
    { label: 'Contact', cell: ({ form: { fullName, email } }) => createElement('span', { className: 'stack' }, createElement('span', { text: fullName }), createElement('small', { text: email })) },
    { label: 'Plan', cell: ({ plan }) => plan },
    { label: 'Date', cell: ({ createdAt }) => Format.date(createdAt) },
    { label: 'Paiement', cell: Components.paymentBadge },
    { label: 'Statut', cell: Components.statusBadge },
    { label: 'Mise à jour', cell: ({ updatedAt }) => Format.date(updatedAt) },
    { label: 'Action', cell: ({ reference }) => Components.link('Ouvrir', detailUrl(reference)) },
  ];

  const normalize = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  function matches(request, filters) {
    const search = normalize(filters.search);
    const day = Format.isoDay(new Date(request.createdAt));
    return (!search || [request.reference, request.organizationName, request.form.email].some((text) => normalize(text).includes(search)))
      && (!filters.status || filters.status.split('.').includes(request.status))
      && (!filters.plan || request.planId === filters.plan)
      && (!filters.payment || request.paymentStatus === filters.payment)
      && (!filters.organization || request.organizationName === filters.organization)
      && (!filters.from || day >= filters.from)
      && (!filters.to || day <= filters.to);
  }

  /* Garde l’organisation choisie quand la liste est reconstruite. */
  function renderOrganizations(requests) {
    const select = form.elements.organization;
    const selected = select.value;
    const names = [...new Set(requests.map(({ organizationName }) => organizationName))].sort((a, b) => a.localeCompare(b, 'fr'));
    select.replaceChildren(new Option('Toutes', ''), ...names.map((name) => new Option(name, name)));
    select.value = names.includes(selected) ? selected : '';
  }

  function render() {
    const requests = Requests.list(Shell.account);
    renderOrganizations(requests);
    const filters = Object.fromEntries(new FormData(form));
    filters.search = filters.search.trim();
    const results = requests.filter((request) => matches(request, filters));
    byId('result-count').textContent = `${Format.plural(results.length, 'demande')} sur ${requests.length}`;
    byId('admin-request-list').replaceChildren(results.length
      ? Components.table('Demandes des clients', COLUMNS, results)
      : Components.emptyState('search', 'Aucune demande trouvée', 'Modifiez votre recherche ou effacez les filtres.'));
  }

  const optionsOf = (entries) => Object.entries(entries).filter(([id]) => id !== 'draft').map(([value, { label }]) => ({ value, label }));
  Dom.fillSelect(form.elements.status, [
    { value: '', label: 'Tous' }, ...optionsOf(statuses),
    // Regroupements ouverts depuis le tableau de bord.
    { value: 'proof_submitted.payment_under_verification', label: 'Justificatifs à vérifier' },
    { value: 'approved.completed', label: 'Approuvées ou terminées' },
  ]);
  Dom.fillSelect(form.elements.plan, [{ value: '', label: 'Tous' }, ...INNOGEC_CONFIG.plans.map(({ id, name }) => ({ value: id, label: name }))]);
  Dom.fillSelect(form.elements.payment, [{ value: '', label: 'Tous' }, ...optionsOf(paymentStatuses)]);

  const preset = new URLSearchParams(window.location.search).get('statut');
  if ([...form.elements.status.options].some(({ value }) => value === preset)) form.elements.status.value = preset;

  form.addEventListener('input', render);
  form.addEventListener('submit', (event) => event.preventDefault());
  form.addEventListener('reset', () => setTimeout(render)); // Les champs sont vidés après l’événement.
  Shell.start({ render });
})();
