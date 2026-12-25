/* Sous-menus de la navigation : au survol avec une souris, au clic ou au clavier partout. */
(() => {
  'use strict';

  const CLOSE_DELAY = 140; // Laisse le temps de passer du lien au panneau.
  const compact = window.matchMedia('(max-width: 1139px)');
  const groups = [...document.querySelectorAll('.nav__group')];
  const buttonOf = (group) => group.querySelector('.nav__more');
  const isOpen = (group) => buttonOf(group).getAttribute('aria-expanded') === 'true';

  function setOpen(group, open) {
    buttonOf(group).setAttribute('aria-expanded', String(open));
    if (open) groups.filter((other) => other !== group).forEach((other) => setOpen(other, false));
  }

  groups.forEach((group) => {
    let timer;
    const button = buttonOf(group);
    button.addEventListener('click', (event) => {
      // À la souris, le survol a déjà ouvert le panneau : le clic ne doit pas le refermer aussitôt.
      const openedByHover = event.detail > 0 && Motion.hasPointer && !compact.matches;
      setOpen(group, openedByHover || !isOpen(group));
    });
    group.addEventListener('pointerenter', ({ pointerType }) => {
      clearTimeout(timer);
      if (pointerType === 'mouse' && !compact.matches) setOpen(group, true);
    });
    group.addEventListener('pointerleave', ({ pointerType }) => {
      if (pointerType === 'mouse' && !compact.matches) timer = setTimeout(() => setOpen(group, false), CLOSE_DELAY);
    });
    group.addEventListener('focusout', ({ relatedTarget }) => {
      if (!compact.matches && !group.contains(relatedTarget)) setOpen(group, false);
    });
    group.addEventListener('click', ({ target }) => { if (target.closest('a')) setOpen(group, false); });
    group.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !isOpen(group)) return;
      event.stopPropagation(); // Ferme le sous-menu avant le menu mobile.
      setOpen(group, false);
      button.focus();
    });
  });
  document.addEventListener('click', ({ target }) => {
    groups.filter((group) => !group.contains(target)).forEach((group) => setOpen(group, false));
  });
})();
