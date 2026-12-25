/* Mouvements de la console : arrivée des blocs, compteurs et confirmation d’un justificatif. */
(() => {
  'use strict';

  const { byId } = Dom;

  /* À l’ouverture seulement : les mises à jour suivantes s’affichent sans délai. */
  if (Motion.canMove) {
    document.body.classList.add('is-entering');
    setTimeout(() => document.body.classList.remove('is-entering'), 1200);
    document.querySelectorAll('.stat__value').forEach((node) => {
      const value = Number(node.textContent);
      if (value > 0) Motion.count(node, { to: value, duration: 700 });
    });
  }

  /* Tableau de bord : part du parcours déjà franchie. La page est redessinée à chaque changement. */
  const request = byId('current-request');
  function addGauge() {
    const head = request.querySelector('.current__head');
    if (!head || request.querySelector('.gauge')) return;
    const steps = [...request.querySelectorAll('.tracker__step')];
    const done = steps.filter((step) => step.classList.contains('is-done')).length;
    const gauge = Brand.createGauge('étapes franchies');
    gauge.value.textContent = `${done}/${steps.length}`;
    gauge.setRatio(0);
    head.append(gauge.node);
    request.classList.add('has-gauge');
    void gauge.node.offsetWidth; // L’arrivée part de zéro.
    gauge.setRatio(done / steps.length);
  }
  if (request) {
    addGauge();
    new MutationObserver(addGauge).observe(request, { childList: true });
  }

  /* Le formulaire disparaît après l’envoi : l’état du paiement prend le relais, avec une coche. */
  const proof = byId('proof-section');
  if (!proof) return;
  const state = byId('payment-status');
  let isSubmitting = false;
  document.addEventListener('submit', ({ target }) => { isSubmitting = Boolean(target.closest('.dialog')); }, true);
  byId('payment-picker').addEventListener('change', () => {
    isSubmitting = false;
    state.classList.remove('is-confirmed');
  });
  new MutationObserver(() => {
    if (!proof.hidden || !isSubmitting) return;
    isSubmitting = false;
    state.classList.add('is-confirmed');
    state.prepend(Motion.createCheckMark('confirm-mark'));
    // Après la fermeture de la fenêtre, qui rend le focus et peut déplacer la page.
    setTimeout(() => state.scrollIntoView({ block: 'center', behavior: Motion.canMove ? 'smooth' : 'auto' }));
  }).observe(proof, { attributeFilter: ['hidden'] });
})();
