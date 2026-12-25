/* Simulateur et plans : valeurs qui défilent, niveau du plan, transitions de prix. Ne calcule aucune règle. */
(() => {
  'use strict';

  const { byId, createElement } = Dom;
  const { plans } = INNOGEC_CONFIG;
  const VOLUMES = ['trials', 'users'];

  /* Bulle au-dessus de chaque curseur */
  const bubbles = Object.fromEntries(VOLUMES.map((name) => {
    const bubble = createElement('span', { className: 'volume__bubble', attributes: { 'aria-hidden': 'true' } });
    byId(`${name}-marks`).append(bubble);
    return [name, bubble];
  }));

  /* Niveau du plan conseillé, de 1 à 3 */
  const levels = plans.map(() => createElement('span'));
  byId('result-plan').after(createElement('div', { className: 'result__levels', attributes: { 'aria-hidden': 'true' } }, ...levels));

  let previous = null; // { volumes, plan }

  function moveBubble(name, volumes) {
    const range = byId(`${name}-range`);
    const ratio = (Number(range.value) - Number(range.min)) / (Number(range.max) - Number(range.min));
    bubbles[name].style.setProperty('--value', ratio);
    Motion.count(bubbles[name], { from: previous?.volumes[name] ?? volumes[name], to: volumes[name], duration: 300 });
  }

  /* Le prix défile entre deux montants connus. Sinon, le nouveau libellé glisse à sa place. */
  function changePrice(from, to) {
    const price = byId('result-price');
    if (typeof from.monthlyPrice === 'number' && typeof to.monthlyPrice === 'number') {
      Motion.count(price, {
        from: from.monthlyPrice,
        to: to.monthlyPrice,
        duration: 600,
        format: (monthlyPrice) => Pricing.priceLabel({ ...to, monthlyPrice }),
      });
    }
    Motion.replay(price, 'is-new');
  }

  Offer.onChange((volumes, plan) => {
    VOLUMES.forEach((name) => moveBubble(name, volumes));
    if (previous?.plan !== plan) {
      const level = plans.indexOf(plan);
      levels.forEach((mark, index) => mark.classList.toggle('is-on', index <= level));
      if (previous) {
        changePrice(previous.plan, plan);
        Motion.replay(byId('result'), level > plans.indexOf(previous.plan) ? 'is-rising' : 'is-falling');
        Motion.replay(byId('request-plan'), 'is-new');
      }
    }
    previous = { volumes, plan };
  });
  byId('result').addEventListener('animationend', () => byId('result').classList.remove('is-rising', 'is-falling'));
})();
