/* Comparaison des plans : une colonne lumineuse suit l’offre simulée, ou le plan survolé. Tout vient de la configuration. */
(() => {
  'use strict';

  const { byId, createElement } = Dom;
  const { plans, features } = INNOGEC_CONFIG;
  const table = byId('plan-compare');

  const limit = (value) => (value === null ? 'Sans limite' : `${value} max.`);
  const isIncluded = (plan, feature) => plans.indexOf(plan) >= plans.findIndex(({ id }) => id === feature.fromPlan);

  function featureCell(plan, feature) {
    const included = isIncluded(plan, feature);
    return createElement('td', { className: included ? 'is-included' : '' },
      included ? Icons.create('check') : createElement('span', { text: '–', attributes: { 'aria-hidden': 'true' } }),
      createElement('span', { className: 'visually-hidden', text: included ? 'Inclus' : 'Non inclus' }));
  }
  const row = (label, cells) => createElement('tr', {}, createElement('th', { text: label, attributes: { scope: 'row' } }), ...cells);

  const beam = createElement('span', { className: 'plan-compare__beam', attributes: { 'aria-hidden': 'true' } });
  const heads = plans.map(({ name }) => createElement('th', { text: name, attributes: { scope: 'col' } }));
  table.append(createElement('h3', { text: 'Comparez les plans' }),
    createElement('div', { className: 'plan-compare__frame' }, beam,
      createElement('table', {},
        createElement('caption', { className: 'visually-hidden', text: 'Limites et fonctions de chaque plan' }),
        createElement('thead', {}, createElement('tr', {}, createElement('td'), ...heads)),
        createElement('tbody', {},
          row('Essais cliniques', plans.map(({ limits }) => createElement('td', { text: limit(limits.trials) }))),
          row('Utilisateurs', plans.map(({ limits }) => createElement('td', { text: limit(limits.users) }))),
          ...features.map((feature) => row(feature.title, plans.map((plan) => featureCell(plan, feature))))))));
  table.querySelectorAll('.icon path').forEach((path) => path.setAttribute('pathLength', '1'));

  let selected = 0;
  function light(index) {
    table.style.setProperty('--column', index);
    table.querySelectorAll('tr').forEach(({ cells }) => [...cells].forEach((cell, position) => cell.classList.toggle('is-lit', position === index + 1)));
  }
  Offer.onChange((volumes, plan) => {
    selected = plans.indexOf(plan);
    heads.forEach((head, index) => head.classList.toggle('is-selected', index === selected));
    light(selected);
  });
  table.addEventListener('pointerover', ({ target }) => {
    const index = target.closest('td, th')?.cellIndex;
    if (index > 0) light(index - 1);
  });
  table.addEventListener('pointerleave', () => light(selected));
})();
