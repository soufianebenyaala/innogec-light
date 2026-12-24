/* Centre de notifications du client. */
(() => {
  'use strict';

  const { byId, createElement } = Dom;
  const { account } = Shell;

  function createItem(notification) {
    const { id, title, message, at, read, reference } = notification;
    const open = Components.link(`Voir la demande ${reference}`, `request-details.html?ref=${reference}`);
    open.addEventListener('click', () => Requests.markRead(account, id));
    let mark = null;
    if (!read) {
      mark = createElement('button', { className: 'link-button', text: 'Marquer comme lue', attributes: { type: 'button', 'aria-label': `Marquer comme lue : ${title}` } });
      mark.addEventListener('click', () => {
        Requests.markRead(account, id);
        Shell.refresh();
        byId('contenu').focus();
      });
    }
    return createElement('li', { className: `notification${read ? '' : ' is-unread'}` },
      Icons.create('bell'),
      createElement('div', { className: 'notification__body' },
        createElement('h2', { text: title }, read ? null : createElement('span', { className: 'tag', text: 'Non lue' })),
        createElement('p', { text: message }),
        createElement('p', { className: 'muted', text: Format.dateTime(at) }),
        createElement('div', { className: 'actions' }, open, mark)));
  }

  byId('mark-all').addEventListener('click', () => {
    Requests.markRead(account);
    Components.toast('Toutes les notifications sont lues.');
    Shell.refresh();
  });

  Shell.start({
    render() {
      const notifications = Requests.notifications(account);
      byId('mark-all').hidden = notifications.every(({ read }) => read);
      byId('notification-list').replaceChildren(...notifications.map(createItem));
      byId('notification-empty').hidden = notifications.length > 0;
      byId('notification-empty').replaceChildren(Components.emptyState('bell', 'Aucune notification', 'Vous serez prévenu ici à chaque étape de votre demande.'));
    },
  });
})();
