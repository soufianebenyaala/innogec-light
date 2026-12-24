/* Liste des demandes du client. */
(() => {
  'use strict';

  const { byId } = Dom;

  const COLUMNS = [
    { label: 'Référence', cell: ({ reference }) => Components.link(reference, `request-details.html?ref=${reference}`) },
    { label: 'Date', cell: ({ createdAt }) => Format.date(createdAt) },
    { label: 'Organisation', cell: ({ organizationName }) => organizationName },
    { label: 'Plan', cell: ({ plan }) => plan },
    { label: 'Statut', cell: Components.statusBadge },
    { label: 'Mise à jour', cell: ({ updatedAt }) => Format.dateTime(updatedAt) },
    { label: 'Action', cell: ({ reference }) => Components.link('Voir le détail', `request-details.html?ref=${reference}`) },
  ];

  Shell.start({
    render() {
      const requests = Requests.list(Shell.account);
      byId('request-list').replaceChildren(requests.length
        ? Components.table('Mes demandes', COLUMNS, requests)
        : Components.emptyState('requests', 'Aucune demande', 'Configurez votre abonnement pour envoyer votre première demande.', { label: 'Choisir un plan', href: '../index.html#tarifs' }));
    },
  });
})();
