/* Menu, rubrique active et accès au compte. */
(() => {
  'use strict';

  const { byId } = Dom;
  const toggle = byId('menu-toggle');
  const nav = byId('main-nav');

  function setOpen(open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  }

  toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  nav.addEventListener('click', (event) => { if (event.target.closest('a')) setOpen(false); });
  document.addEventListener('click', (event) => { if (!event.target.closest('.header')) setOpen(false); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });

  /* Le lien « Connexion » mène directement à l’espace de la personne déjà connectée. */
  const account = Auth.current();
  document.querySelectorAll('[data-account-link]').forEach((link) => {
    if (!account) return;
    link.textContent = 'Mon compte';
    link.href = `console/${Auth.homeFor(account)}`;
  });

  const links = new Map([...nav.querySelectorAll('a[href^="#"]')].map((link) => [link.hash.slice(1), link]));
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      const link = links.get(target.id);
      if (isIntersecting) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
  }, { rootMargin: '-45% 0px -54% 0px' });
  links.forEach((link, id) => observer.observe(byId(id)));

  Icons.hydrate();
})();
