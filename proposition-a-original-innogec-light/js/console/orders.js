/* Commandes : demandes pour lesquelles un paiement a été demandé. */
(() => {
  'use strict';

  const { byId } = Dom;

  const COLUMNS = [
    { label: 'Demande', cell: ({ reference }) => Components.link(reference, `request-details.html?ref=${reference}`) },
    { label: 'Plan', cell: ({ plan }) => plan },
    { label: 'Volumes', cell: ({ trialsCount, usersCount }) => Pricing.volumesLabel({ trials: trialsCount, users: usersCount }) },
    { label: 'Montant', cell: ({ payment }) => Format.amount(payment.amount) },
    { label: 'Paiement', cell: Components.paymentBadge },
    { label: 'Commandé le', cell: ({ payment }) => Format.date(payment.requestedAt) },
    { label: 'Action', cell: ({ reference }) => Components.link('Voir le paiement', `payments.html?ref=${reference}`) },
  ];

  Shell.start({
    render() {
      const orders = Requests.orders(Shell.account);
      byId('order-list').replaceChildren(orders.length
        ? Components.table('Mes commandes', COLUMNS, orders)
        : Components.emptyState('orders', 'Aucune commande', 'Une commande apparaît quand notre équipe a examiné votre demande et vous invite à payer.', { label: 'Voir mes demandes', href: 'requests.html' }));
    },
  });
})();
