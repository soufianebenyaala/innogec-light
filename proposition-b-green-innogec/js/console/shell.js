/*
 * Cadre commun de la console : accès par rôle, en-tête, menu latéral et déconnexion.
 * Chaque page appelle Shell.start({ render }) ; `render` est rappelé quand les données changent.
 */
const Shell = (() => {
  const { byId, createElement } = Dom;
  const { page, role, root } = document.body.dataset; // `root` : chemin vers le dossier de la proposition.
  const consolePath = `${root}console/`;

  const MENUS = {
    customer: [
      { page: 'dashboard', label: 'Tableau de bord', icon: 'home', href: 'dashboard.html' },
      { page: 'requests', label: 'Mes demandes', icon: 'requests', href: 'requests.html' },
      { page: 'orders', label: 'Mes commandes', icon: 'orders', href: 'orders.html' },
      { page: 'payments', label: 'Paiements', icon: 'card', href: 'payments.html' },
      { page: 'documents', label: 'Documents', icon: 'file', href: 'documents.html' },
      { page: 'notifications', label: 'Notifications', icon: 'bell', href: 'notifications.html' },
      { page: 'profile', label: 'Profil', icon: 'user', href: 'profile.html' },
    ],
    admin: [
      { page: 'dashboard', label: 'Tableau de bord', icon: 'home', href: 'admin/dashboard.html' },
      { page: 'requests', label: 'Demandes', icon: 'requests', href: 'admin/requests.html' },
    ],
  };

  const account = Auth.current();
  let renderPage = () => {};

  function redirect(path) {
    window.location.replace(consolePath + path);
  }

  /* Renvoie vers la connexion, ou vers l’espace correspondant au rôle connecté. */
  function isAllowed() {
    if (!account) {
      const current = `${role === 'admin' ? 'admin/' : ''}${window.location.pathname.split('/').pop()}${window.location.search}`;
      redirect(`login.html?next=${encodeURIComponent(current)}`);
      return false;
    }
    if (account.role !== role) {
      redirect(Auth.homeFor(account));
      return false;
    }
    return true;
  }

  function logout() {
    Auth.logout();
    redirect('login.html');
  }

  function logoutButton(className) {
    const button = createElement('button', { className, attributes: { type: 'button' } }, Icons.create('logout'), createElement('span', { text: 'Déconnexion' }));
    button.addEventListener('click', logout);
    return button;
  }

  const unreadCount = () => Requests.notifications(account).filter(({ read }) => !read).length;

  /* ---------- En-tête ---------- */

  function createProfileMenu() {
    const menu = createElement('div', { className: 'user-menu__panel', attributes: { id: 'user-menu', hidden: '' } },
      createElement('p', { className: 'user-menu__identity' }, createElement('strong', { text: account.name }), createElement('span', { text: account.email })),
      role === 'customer' && createElement('a', { attributes: { href: `${consolePath}profile.html` } }, Icons.create('user'), 'Mon profil'),
      createElement('a', { attributes: { href: `${root}index.html` } }, Icons.create('external'), 'Voir le site public'),
      logoutButton('user-menu__logout'));
    const button = createElement('button', { className: 'user-menu__button', attributes: { type: 'button', 'aria-expanded': 'false', 'aria-controls': 'user-menu', 'aria-label': `Menu de ${account.name}` } },
      createElement('span', { className: 'avatar', text: account.name.split(' ').map(([initial]) => initial).join(''), attributes: { 'aria-hidden': 'true' } }),
      createElement('span', { className: 'user-menu__name', text: account.name }));
    const container = createElement('div', { className: 'user-menu' }, button, menu);
    const setOpen = (open) => {
      menu.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
    };
    button.addEventListener('click', () => setOpen(menu.hidden));
    document.addEventListener('click', (event) => { if (!container.contains(event.target)) setOpen(false); });
    container.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || menu.hidden) return;
      setOpen(false);
      button.focus();
    });
    return container;
  }

  function createHeader() {
    const toggle = createElement('button', { className: 'icon-button topbar__toggle', attributes: { type: 'button', 'aria-label': 'Ouvrir le menu', 'aria-expanded': 'false', 'aria-controls': 'sidebar' } }, Icons.create('menu'));
    toggle.addEventListener('click', () => setMenuOpen(!document.body.classList.contains('is-menu-open')));
    return createElement('header', { className: 'topbar' },
      toggle,
      createElement('a', { className: 'topbar__brand', attributes: { href: consolePath + MENUS[role][0].href } },
        createElement('img', { attributes: { src: `${root}assets/logo-console.svg`, alt: 'Innogec Light, tableau de bord', height: '32' } })),
      createElement('span', { className: 'topbar__space', text: role === 'admin' ? 'Administration' : 'Espace client' }),
      createElement('span', { className: 'topbar__organization', attributes: { id: 'organization-name' } }),
      role === 'customer' && createElement('a', { className: 'icon-button topbar__bell', attributes: { href: `${consolePath}notifications.html`, id: 'bell' } },
        Icons.create('bell'), createElement('span', { className: 'count', attributes: { id: 'bell-count', 'aria-hidden': 'true' } })),
      createProfileMenu());
  }

  function setMenuOpen(open) {
    document.body.classList.toggle('is-menu-open', open);
    const toggle = document.querySelector('.topbar__toggle');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  }

  /* ---------- Menu latéral ---------- */

  function createSidebar() {
    const items = MENUS[role].map((item) => {
      const link = createElement('a', { attributes: { href: consolePath + item.href } }, Icons.create(item.icon), createElement('span', { text: item.label }));
      if (item.page === page) link.setAttribute('aria-current', 'page');
      if (item.page === 'notifications') link.append(createElement('span', { className: 'count', attributes: { id: 'menu-count' } }));
      return createElement('li', {}, link);
    });
    const action = role === 'admin' ? createResetButton() : createElement('a', { className: 'sidebar__action', attributes: { href: `${root}index.html#simulateur` } },
      Icons.create('plus'), createElement('span', { text: 'Nouvelle demande' }));
    return createElement('aside', { className: 'sidebar', attributes: { id: 'sidebar' } },
      createElement('nav', { attributes: { 'aria-label': 'Menu de la console' } }, createElement('ul', {}, ...items)),
      createElement('div', { className: 'sidebar__foot' }, action, logoutButton('sidebar__logout')));
  }

  function createResetButton() {
    const button = createElement('button', { className: 'sidebar__action', attributes: { type: 'button', id: 'reset-demo' } }, Icons.create('refresh'), createElement('span', { text: 'Réinitialiser la démo' }));
    button.addEventListener('click', () => Components.dialog({
      title: 'Réinitialiser la démo ?',
      text: 'Les demandes, notifications, documents et profils reviennent à leur état de départ. Les comptes de démonstration ne changent pas.',
      confirmLabel: 'Réinitialiser',
      danger: true,
      async onConfirm() {
        await Files.clear();
        Store.reset();
        Components.toast('Les données de démonstration sont réinitialisées.');
        refresh();
      },
    }));
    return button;
  }

  /* ---------- Démarrage ---------- */

  function renderFrame() {
    if (role === 'admin') {
      byId('organization-name').textContent = 'Équipe Innogec Light';
      return;
    }
    byId('organization-name').textContent = Requests.profile(account).organization;
    const count = unreadCount();
    byId('bell').setAttribute('aria-label', count ? `Notifications, ${Format.plural(count, 'non lue')}` : 'Notifications');
    ['bell-count', 'menu-count'].forEach((id) => {
      byId(id).textContent = count;
      byId(id).hidden = count === 0;
    });
  }

  function refresh() {
    renderFrame();
    renderPage();
  }

  function start({ render }) {
    if (!isAllowed()) return;
    renderPage = render;
    byId('contenu').before(createHeader(), createSidebar());
    const scrim = createElement('div', { className: 'scrim' });
    scrim.addEventListener('click', () => setMenuOpen(false));
    document.body.append(scrim);
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') setMenuOpen(false); });
    Icons.hydrate();
    refresh();
    document.body.classList.add('is-ready');
    Store.onExternalChange(refresh);
  }

  /* Enregistre un changement, confirme à l’écran et rafraîchit la page. */
  async function run(action, message) {
    await action();
    Components.toast(message);
    refresh();
  }

  return { account, start, refresh, run };
})();
