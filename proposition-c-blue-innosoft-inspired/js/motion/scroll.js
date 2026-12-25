/* Mouvements liés au défilement : entrée des blocs, étapes, progression, rubrique active. */
(() => {
  'use strict';

  const { byId, createElement } = Dom;
  const root = document.documentElement;
  const REVEALED = [
    '.section h2', '.section__lead', '.benefit', '.feature', '.plan', '.compare tbody tr', '.limits', '.demo__inner figure',
    '.simulator', '.plan-compare', '.step-detail', '.faq__item', '.steps li', '.form-progress', '.request__aside', '.contact__form',
  ].join(',');

  // Longueur ramenée à 1, pour que toutes les icônes se tracent à la même vitesse (motion.css).
  document.querySelectorAll('.benefit__icon path, .feature__icon path').forEach((path) => path.setAttribute('pathLength', '1'));

  /* ---------- Entrée des blocs ---------- */

  function initReveal() {
    const nodes = document.querySelectorAll(REVEALED);
    nodes.forEach((node) => {
      const siblings = [...node.parentElement.children].filter((sibling) => sibling.tagName === node.tagName);
      node.style.setProperty('--order', siblings.indexOf(node) % 4);
      node.classList.add('reveal');
    });
    Motion.onceVisible(nodes, (node) => {
      node.classList.add('is-in');
      // La classe est retirée à la fin, pour rendre au bloc ses propres transitions de survol.
      node.addEventListener('transitionend', function finish(event) {
        if (event.target !== node || event.propertyName !== 'opacity') return;
        node.removeEventListener('transitionend', finish);
        node.classList.remove('reveal', 'is-in');
        node.classList.add('has-entered');
      });
    }, { rootMargin: '0px 0px -10% 0px' });
  }

  /* ---------- Compteurs ---------- */

  const initCounters = () => Motion.onceVisible(document.querySelectorAll('[data-count]'), (node) => {
    Motion.count(node, { to: Number(node.dataset.count), duration: 1200 });
  });

  /* ---------- Étapes : la ligne avance avec la lecture ---------- */

  const steps = byId('steps');
  const items = [...steps.children];

  function updateSteps() {
    if (steps.dataset.chosen) return; // Le visiteur a choisi une étape.
    const box = steps.getBoundingClientRect();
    const start = window.innerHeight * 0.85;
    const distance = window.innerHeight * 0.4 + box.height * 0.6;
    const progress = Motion.canMove ? Math.min(Math.max((start - box.top) / distance, 0), 1) : 1;
    const reached = Math.round(progress * items.length);
    steps.style.setProperty('--reached', reached / items.length);
    steps.style.setProperty('--progress', reached ? (reached - 1) / (items.length - 1) : 0);
    items.forEach((item, index) => {
      item.classList.toggle('is-lit', index < reached);
      item.classList.toggle('is-current', index === reached - 1 && reached < items.length);
    });
  }

  /* ---------- En-tête et progression de lecture ---------- */

  const header = document.querySelector('.header');
  const progressBar = createElement('span', { className: 'scroll-progress', attributes: { 'aria-hidden': 'true' } });
  header.append(progressBar);

  function update() {
    const scrollable = root.scrollHeight - window.innerHeight;
    progressBar.style.transform = `scaleX(${scrollable > 0 ? window.scrollY / scrollable : 0})`;
    header.classList.toggle('is-scrolled', window.scrollY > 12);
    byId('accueil').style.setProperty('--scrolled', Math.min(window.scrollY / 480, 1));
    updateSteps();
  }
  const scheduleUpdate = Motion.perFrame(update);

  /* ---------- Repère de la rubrique active ---------- */

  function initNavIndicator() {
    const nav = byId('main-nav');
    const indicator = createElement('span', { className: 'nav__indicator', attributes: { 'aria-hidden': 'true' } });
    nav.prepend(indicator);
    function place() {
      const active = nav.querySelector('[aria-current]:not(.button)');
      const link = active?.closest('.nav__group') ?? active;
      indicator.classList.toggle('is-visible', Boolean(link));
      if (!link) return;
      const box = link.getBoundingClientRect();
      const origin = indicator.offsetParent?.getBoundingClientRect().left ?? 0;
      indicator.style.width = `${box.width}px`;
      indicator.style.transform = `translateX(${box.left - origin}px)`;
    }
    new MutationObserver(place).observe(nav, { subtree: true, attributeFilter: ['aria-current'] });
    window.addEventListener('resize', place);
    document.fonts.ready.then(place);
  }

  /* ---------- Décors animés : arrêtés hors de l’écran ou à la demande ---------- */

  function initAmbient() {
    const observer = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
      target.classList.toggle('is-offscreen', !isIntersecting);
    }));
    document.querySelectorAll('[data-ambient]').forEach((node) => observer.observe(node));

    const button = byId('motion-toggle');
    if (!Motion.canMove) return;
    button.hidden = false;
    function setPaused(isPaused) {
      root.classList.toggle('is-paused', isPaused);
      button.textContent = isPaused ? 'Relancer l’animation' : 'Arrêter l’animation';
      Store.session.set('motionPaused', isPaused);
    }
    button.addEventListener('click', () => setPaused(!root.classList.contains('is-paused')));
    setPaused(Boolean(Store.session.get('motionPaused')));
  }

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  update();
  initNavIndicator();
  initAmbient();
  if (Motion.canMove) {
    initReveal();
    initCounters();
  }
})();
