/* Volumes choisis, cartes des plans et simulateur. Les autres scripts lisent les volumes ici. */
const Offer = (() => {
  const { plans, pricing, simulator, features } = INNOGEC_CONFIG;
  const { byId, createElement } = Dom;
  const VOLUMES = ['trials', 'users'];

  const saved = Store.session.get('volumes');
  const state = { ...(saved || simulator.defaults) };
  let hasChosen = Boolean(saved);
  const listeners = [];

  const volumes = () => ({ trials: state.trials, users: state.users });
  const plan = () => Pricing.recommend(state);

  function changed() {
    Store.session.set('volumes', volumes());
    render();
  }

  function setVolumes(values) {
    Object.assign(state, values);
    hasChosen = true;
    changed();
  }

  function setVolume(name, rawValue) {
    const value = Math.round(Number(rawValue));
    if (rawValue === '' || !Number.isFinite(value)) return;
    setVolumes({ [name]: Math.min(Math.max(value, simulator.min), simulator.inputMax) });
  }

  /* ---------- Fonctions et cartes des plans ---------- */

  function createFeature(feature) {
    const { name } = Pricing.findPlan(feature.fromPlan);
    const isBase = feature.fromPlan === plans[0].id;
    return createElement('li', { className: 'feature', attributes: { 'data-from': feature.fromPlan } },
      createElement('span', { className: 'feature__icon' }, Icons.create(feature.icon)),
      createElement('h3', { text: feature.title }),
      createElement('p', { text: feature.text }),
      createElement('span', { className: 'feature__plan', text: isBase ? 'Tous les plans' : `Dès le plan ${name}` }));
  }

  const createList = (className, items) => createElement('ul', { className }, ...items.map((text) => createElement('li', { text })));

  function createPlanCard(item) {
    const cta = createElement('a', {
      className: `button ${item.highlighted ? 'button--primary' : 'button--outline'}`,
      text: item.cta,
      attributes: { href: item.ctaTarget === 'contact' ? '#contact' : '#demande' },
    });
    cta.addEventListener('click', () => choosePlan(item));

    let note = 'Par instance';
    if (item.onQuote) note = 'Selon votre périmètre';
    else if (Pricing.isPending(item)) note = pricing.placeholderNote;

    return createElement('article', {
      className: `plan${item.highlighted ? ' plan--highlighted' : ''}`,
      attributes: { 'data-plan': item.id, 'data-spotlight': '' },
    },
    SiteTheme.planVisual(item, plans.indexOf(item), plans.length),
    createElement('div', { className: 'plan__head' },
      createElement('h3', { text: item.name }),
      item.highlighted && createElement('span', { className: 'tag', text: 'Recommandé' })),
    createList('plan__limits', Pricing.limitLabels(item)),
    createElement('p', { className: 'plan__price', text: Pricing.priceLabel(item) }),
    createElement('p', { className: 'plan__note', text: note }),
    createList('plan__features', item.features),
    cta,
    createElement('p', { className: 'plan__selected', text: 'Correspond à votre simulation' }));
  }

  function choosePlan(item) {
    // Les volumes déjà simulés sont conservés s’ils correspondent à ce plan.
    setVolumes(hasChosen && plan() === item ? {} : item.preset);
  }

  /* ---------- Simulateur ---------- */

  function createSliderMarks(name) {
    const span = simulator.sliderMax - simulator.min;
    return plans.filter(({ limits }) => limits[name] !== null).map(({ limits }) => {
      const mark = createElement('span', { text: String(limits[name]) });
      mark.style.setProperty('--position', (limits[name] - simulator.min) / span);
      return mark;
    });
  }

  function bindNumber(input, name) {
    Object.assign(input, { min: simulator.min, max: simulator.inputMax });
    input.addEventListener('input', () => setVolume(name, input.value));
    input.addEventListener('change', () => { input.value = state[name]; });
  }

  function initInputs() {
    VOLUMES.forEach((name) => {
      const range = byId(`${name}-range`);
      Object.assign(range, { min: simulator.min, max: simulator.sliderMax });
      range.addEventListener('input', () => setVolume(name, range.value));
      byId(`${name}-marks`).append(...createSliderMarks(name));
      bindNumber(byId(`${name}-number`), name);
      bindNumber(byId(`request-${name}`), name);
    });
    byId('simulator-continue').addEventListener('click', () => setVolumes({}));
  }

  function renderInputs() {
    VOLUMES.forEach((name) => {
      const range = byId(`${name}-range`);
      range.value = state[name];
      const ratio = (Number(range.value) - simulator.min) / (simulator.sliderMax - simulator.min);
      range.style.setProperty('--fill', `${ratio * 100}%`);
      [byId(`${name}-number`), byId(`request-${name}`)].forEach((input) => {
        // Ne pas réécrire le champ pendant la frappe (saisie provisoire hors limites).
        if (document.activeElement !== input) input.value = state[name];
      });
    });
  }

  function render() {
    const current = plan();
    renderInputs();
    const resultPlan = byId('result-plan');
    if (resultPlan.textContent !== current.name) {
      resultPlan.textContent = current.name;
      resultPlan.classList.remove('is-new');
      void resultPlan.offsetWidth; // Force le navigateur à rejouer l’animation.
      resultPlan.classList.add('is-new');
    }
    byId('result-volumes').textContent = Pricing.volumesLabel(state);
    byId('result-price').textContent = Pricing.priceLabel(current);
    byId('result-price-note').textContent = Pricing.isPending(current) ? pricing.placeholderNote : '';
    byId('result-reason').textContent = Pricing.explain(state);
    byId('offer-plan').textContent = current.name;
    byId('offer-details').textContent = `${Pricing.volumesLabel(state)} · ${Pricing.priceLabel(current)}`;
    byId('request-plan').textContent = `Plan ${current.name}. ${Pricing.explain(state)}`;
    document.querySelectorAll('[data-plan]').forEach((card) => {
      card.classList.toggle('is-selected', hasChosen && card.dataset.plan === current.id);
    });
    listeners.forEach((listener) => listener(volumes(), current));
  }

  /* Appelle `listener(volumes, plan)` tout de suite, puis à chaque changement. */
  function onChange(listener) {
    listeners.push(listener);
    listener(volumes(), plan());
  }

  byId('feature-list').append(...features.map(createFeature));
  byId('plan-list').append(...plans.map(createPlanCard));
  initInputs();
  render();

  return { volumes, plan, setVolumes, onChange };
})();
