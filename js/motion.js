/* Mouvements liés au défilement et au pointeur. Le contenu reste lisible sans eux. */
(() => {
  'use strict';

  const canMove = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;

  /* ---------- Progression : barre de l’en-tête et ligne des étapes ---------- */

  const progressBar = document.getElementById('scroll-progress');
  const steps = document.getElementById('steps');
  const stepItems = [...steps.children];
  let isScheduled = false;

  function updateScrollProgress() {
    isScheduled = false;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    progressBar.style.transform = `scaleX(${scrollable > 0 ? window.scrollY / scrollable : 0})`;

    // La ligne se remplit pendant que la section traverse l’écran.
    const box = steps.getBoundingClientRect();
    const start = window.innerHeight * 0.85;
    const end = window.innerHeight * 0.35;
    const ratio = Math.min(Math.max((start - box.top) / (start - end + box.height * 0.5), 0), 1);
    const progress = canMove ? ratio : 1;
    steps.style.setProperty('--progress', progress);
    stepItems.forEach((item, index) => {
      item.classList.toggle('is-lit', progress >= index / (stepItems.length - 1) - 0.02);
    });
  }

  function scheduleUpdate() {
    if (isScheduled) return;
    isScheduled = true;
    requestAnimationFrame(updateScrollProgress);
  }

  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  updateScrollProgress();

  if (!canMove) return;

  /* ---------- Illustrations : jouées à l’apparition, rejouées au survol ---------- */

  function play(node) {
    node.classList.remove('is-playing');
    void node.offsetWidth; // Force le navigateur à repartir du début.
    node.classList.add('is-playing');
  }

  const playObserver = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach(({ target }) => {
      play(target);
      playObserver.unobserve(target);
    });
  }, { threshold: 0.5 });

  document.querySelectorAll('[data-play]').forEach((node) => {
    playObserver.observe(node);
    node.addEventListener('pointerenter', () => play(node));
  });

  /* ---------- Entrée des blocs : simple glissement, sans masquer le contenu ---------- */

  const revealObserver = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach(({ target }) => {
      target.classList.add('is-in');
      revealObserver.unobserve(target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });

  document.querySelectorAll('.benefit, .plan, .compare tbody tr, .limits, .demo__visual, .simulator, .panel').forEach((node) => {
    const siblings = [...node.parentElement.children];
    node.style.setProperty('--order', siblings.indexOf(node) % 3);
    node.classList.add('reveal');
    revealObserver.observe(node);
  });

  /* ---------- Halo qui suit le pointeur sur les cartes ---------- */

  document.querySelectorAll('[data-spotlight]').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const box = card.getBoundingClientRect();
      card.style.setProperty('--pointer-x', `${event.clientX - box.left}px`);
      card.style.setProperty('--pointer-y', `${event.clientY - box.top}px`);
    });
  });
})();
