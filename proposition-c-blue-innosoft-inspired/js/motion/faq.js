/* Questions fréquentes : une seule réponse ouverte à la fois. Les limites citées viennent de la configuration des plans. */
(() => {
  'use strict';

  const list = Dom.byId('faq-list');
  const buttons = [...list.querySelectorAll('button')];

  list.querySelectorAll('[data-limit]').forEach((node) => {
    const [plan, volume] = node.dataset.limit.split('.');
    node.textContent = Pricing.findPlan(plan).limits[volume];
  });

  buttons.forEach((button) => button.addEventListener('click', () => {
    const wasOpen = button.getAttribute('aria-expanded') === 'true';
    buttons.forEach((other) => other.setAttribute('aria-expanded', String(other === button && !wasOpen)));
  }));
})();
