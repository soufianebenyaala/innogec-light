/* Frise des étapes : elle avance avec la lecture (scroll.js). Choisir une étape montre qui agit, et où suivre l’étape. */
(() => {
  'use strict';

  const { byId, createElement } = Dom;
  const steps = byId('steps');
  const items = [...steps.children];

  const number = createElement('span', { className: 'step-detail__number', attributes: { 'aria-hidden': 'true' } });
  const title = createElement('strong');
  const text = createElement('p');
  const actor = createElement('dd');
  const place = createElement('dd');
  const detail = byId('step-detail');
  detail.append(number, createElement('div', {}, title, text),
    createElement('dl', {},
      createElement('div', {}, createElement('dt', { text: 'Qui agit' }), actor),
      createElement('div', {}, createElement('dt', { text: 'Où suivre' }), place)));

  function describe(index) {
    if (Number(detail.dataset.step) === index) return;
    const item = items[index];
    detail.dataset.step = index;
    number.textContent = index + 1;
    title.textContent = item.querySelector('h3').textContent;
    text.textContent = item.querySelector('p').textContent;
    actor.textContent = item.dataset.actor;
    place.textContent = item.dataset.place;
    Motion.replay(detail, 'is-new');
  }

  function choose(index) {
    steps.dataset.chosen = index; // Dès lors, le défilement ne change plus l’étape.
    steps.style.setProperty('--progress', index / (items.length - 1));
    items.forEach((item, position) => {
      item.classList.toggle('is-lit', position <= index);
      item.classList.toggle('is-current', position === index);
      item.querySelector('button').setAttribute('aria-pressed', String(position === index));
    });
    detail.setAttribute('aria-live', 'polite');
    describe(index);
  }

  items.forEach((item, index) => {
    const heading = item.querySelector('h3');
    const button = createElement('button', { text: heading.textContent, attributes: { type: 'button', 'aria-pressed': 'false' } });
    button.addEventListener('click', () => choose(index));
    heading.replaceChildren(button);
  });
  new MutationObserver(() => {
    const current = items.findIndex((item) => item.classList.contains('is-current'));
    const lastLit = items.findLastIndex((item) => item.classList.contains('is-lit')); // Lecture terminée : aucune étape courante.
    describe(Math.max(current, lastLit, 0));
  }).observe(steps, { subtree: true, attributeFilter: ['class'] });
  describe(0);
})();
