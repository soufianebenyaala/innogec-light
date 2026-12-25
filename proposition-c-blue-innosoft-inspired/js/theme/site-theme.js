/* Visuels propres à la proposition C : barres inclinées et carte des plans. */
const SiteTheme = (() => {
  const { byId, createElement } = Dom;
  const { plans } = INNOGEC_CONFIG;
  // La carte s’arrête à 100 : au-delà, le point reste au bord.
  const MAP_MAX = 100;

  /* Deux barres : la part d’essais et la part d’utilisateurs couvertes par le plan. */
  function planVisual(plan) {
    const bars = ['trials', 'users'].map((name) => {
      const bar = createElement('span');
      bar.style.setProperty('--length', `${8 + (plan.preset[name] / MAP_MAX) * 84}%`);
      return bar;
    });
    return createElement('div', { className: 'plan-bars', attributes: { 'aria-hidden': 'true' } }, ...bars);
  }

  /* Racine carrée : la zone Essentiel (10) reste visible à côté de la zone Pro (50). */
  const scale = (value) => Math.sqrt(Math.min(value, MAP_MAX) / MAP_MAX) * 100;

  /* Essais en abscisse, utilisateurs en ordonnée : un plan est un carré, votre offre un point. */
  function init() {
    const zones = [...plans].reverse().map((plan) => {
      const zone = createElement('div', { className: 'plan-map__zone' }, createElement('span', { text: plan.name }));
      zone.dataset.zone = plan.id;
      zone.style.setProperty('--size', `${scale(plan.limits.trials ?? MAP_MAX)}%`);
      return zone;
    });
    const point = createElement('div', { className: 'plan-map__point' });
    const area = createElement('div', { className: 'plan-map__area' }, ...zones, point,
      createElement('p', { className: 'plan-map__axis plan-map__axis--y', text: 'Utilisateurs' }));
    byId('plan-map').append(
      area,
      createElement('p', { className: 'plan-map__axis', text: 'Essais cliniques' }),
    );
    Offer.onChange((volumes, current) => {
      zones.forEach((zone) => zone.classList.toggle('is-active', zone.dataset.zone === current.id));
      area.style.setProperty('--x', `${scale(volumes.trials)}%`);
      area.style.setProperty('--y', `${scale(volumes.users)}%`);
    });
  }

  return { planVisual, init };
})();
