/* Visuels propres à la proposition A : la lampe et les silhouettes. */
const SiteTheme = (() => {
  const { byId, createElement } = Dom;
  const { plans, simulator } = INNOGEC_CONFIG;

  /* Plus le plan est grand, plus la lampe éclaire de personnes. */
  const spread = (index, count) => `${12 + (index / (count - 1)) * 38}%`;

  function planVisual(plan, index, count) {
    const lamp = createElement('div', { className: 'lamp', attributes: { 'aria-hidden': 'true' } });
    lamp.style.setProperty('--spread', spread(index, count));
    const size = count * 2 - 1;
    for (let position = 0; position < size; position += 1) {
      const isLit = Math.abs(position - (size - 1) / 2) <= index;
      lamp.append(createElement('span', { className: `person${isLit ? ' is-lit' : ''}` }));
    }
    return lamp;
  }

  /* Une silhouette ou un dossier par unité, jusqu’au maximum du curseur. */
  const crowds = {};

  function createCrowd(name) {
    const marks = Array.from({ length: simulator.sliderMax }, () => createElement('span'));
    byId(`${name}-crowd`).append(...marks);
    crowds[name] = { marks, lit: 0 };
  }

  function renderCrowd(name, value) {
    const crowd = crowds[name];
    const target = Math.min(value, crowd.marks.length);
    const start = Math.min(crowd.lit, target);
    const end = Math.max(crowd.lit, target);
    const step = Math.min(6, 500 / Math.max(end - start, 1));
    for (let index = start; index < end; index += 1) {
      const order = target > crowd.lit ? index - start : end - 1 - index;
      crowd.marks[index].style.transitionDelay = `${Math.round(order * step)}ms`;
      crowd.marks[index].classList.toggle('is-lit', index < target);
    }
    crowd.lit = target;
    const overflow = value - crowd.marks.length;
    byId(`${name}-overflow`).textContent = overflow > 0 ? `+ ${overflow}` : '';
  }

  /* Appelé une fois le simulateur prêt. */
  function init() {
    ['trials', 'users'].forEach(createCrowd);
    Offer.onChange((volumes, plan) => {
      ['trials', 'users'].forEach((name) => renderCrowd(name, volumes[name]));
      byId('result').style.setProperty('--spread', spread(plans.indexOf(plan), plans.length));
    });
  }

  return { planVisual, init };
})();
