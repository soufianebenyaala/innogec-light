/* Visuels propres à la proposition B : une chaîne d’arches, et une échelle commune aux volumes. */
const SiteTheme = (() => {
  const { byId, createElement } = Dom;
  const { plans } = INNOGEC_CONFIG;
  const ARCHES = 16;

  /* Chaîne d’arches, comme celles du logo : sa longueur suit le nombre d’essais proposé par le plan. */
  const CHAIN = `M0 24${Array.from({ length: ARCHES }, (item, index) => `a12 12 0 0 ${index % 2 ? 0 : 1} 24 0`).join('')}`;

  function planVisual(plan) {
    const max = Math.max(...plans.map(({ preset }) => preset.trials));
    const visual = createElement('div', { className: 'plan-chain', attributes: { 'aria-hidden': 'true' } });
    visual.innerHTML = `<svg viewBox="-5 6 394 36"><path d="${CHAIN}"/><path pathLength="1" d="${CHAIN}"/></svg>`;
    visual.style.setProperty('--ratio', plan.preset.trials / max);
    return visual;
  }

  /* Position d’un volume : chaque plan occupe un tiers de l’échelle. */
  function positionOf(name, value) {
    const zone = plans.findIndex(({ limits }) => limits[name] === null || value <= limits[name]);
    const from = zone === 0 ? 0 : plans[zone - 1].limits[name];
    const to = plans[zone].limits[name] ?? INNOGEC_CONFIG.simulator.sliderMax;
    const inside = Math.min((value - from) / (to - from), 1);
    return ((zone + 0.12 + inside * 0.76) / plans.length) * 100;
  }

  function init() {
    const zones = plans.map((plan) => createElement('div', { className: 'scale__zone' },
      createElement('strong', { text: plan.name }),
      createElement('small', { text: plan.limits.trials === null ? 'au-delà' : `jusqu’à ${plan.limits.trials}` })));
    const markers = {
      trials: createElement('span', { className: 'scale__marker scale__marker--trials' }),
      users: createElement('span', { className: 'scale__marker scale__marker--users' }),
    };
    byId('scale').append(createElement('div', { className: 'scale__zones' }, ...zones, markers.trials, markers.users));

    Offer.onChange((volumes, current) => {
      zones.forEach((zone, index) => zone.classList.toggle('is-active', plans[index] === current));
      markers.trials.textContent = Format.plural(volumes.trials, 'essai');
      markers.users.textContent = Format.plural(volumes.users, 'utilisateur');
      Object.entries(markers).forEach(([name, marker]) => marker.style.setProperty('--at', `${positionOf(name, volumes[name])}%`));
    });
  }

  return { planVisual, init };
})();
