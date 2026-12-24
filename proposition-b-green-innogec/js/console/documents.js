/* Tous les documents du client. */
(() => {
  'use strict';

  const { byId } = Dom;

  const COLUMNS = [
    { label: 'Document', cell: ({ document }) => document.name },
    { label: 'Type', cell: ({ document }) => WORKFLOW_CONFIG.documentTypes[document.type] },
    { label: 'Date', cell: ({ document }) => Format.date(document.at) },
    { label: 'Demande', cell: ({ request }) => Components.link(request.reference, `request-details.html?ref=${request.reference}`) },
    { label: 'Statut', cell: ({ document }) => Components.documentBadge(document) },
    { label: 'Action', cell: ({ document, request }) => Components.documentAction(document, request) },
  ];

  Shell.start({
    render() {
      const rows = Requests.list(Shell.account)
        .flatMap((request) => Requests.documentsOf(request).map((document) => ({ document, request })))
        .sort((a, b) => b.document.at.localeCompare(a.document.at));
      byId('document-list').replaceChildren(rows.length
        ? Components.table('Mes documents', COLUMNS, rows)
        : Components.emptyState('file', 'Aucun document', 'Vos justificatifs et récapitulatifs apparaîtront ici.', { label: 'Voir mes demandes', href: 'requests.html' }));
    },
  });
})();
