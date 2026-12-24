/* Hero de la proposition C : un planning d’essais. Le curseur traverse l’année, puis suit le pointeur. */
(() => {
  'use strict';

  const { byId, createElement } = Dom;
  const MONTHS = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];
  // [code, début, fin], en part de l’année.
  const TRIALS = [
    ['CARDIO-01', 0.02, 0.55],
    ['ONCO-07', 0.14, 0.82],
    ['NEURO-12', 0.3, 0.64],
    ['PEDIA-03', 0.46, 0.96],
    ['DERMA-09', 0.6, 0.9],
  ];
  const REST = 0.52;
  const SWEEP_MS = 2600;

  SiteTheme.init();

  const bars = TRIALS.map(([, from, to]) => {
    const bar = createElement('span', { className: 'planning__bar' });
    bar.style.setProperty('--from', `${from * 100}%`);
    bar.style.setProperty('--length', `${(to - from) * 100}%`);
    return bar;
  });
  const label = createElement('strong');
  const cursor = createElement('div', { className: 'planning__cursor' }, createElement('span'), label);
  const body = createElement('div', { className: 'planning__body' },
    ...TRIALS.map(([code], index) => createElement('div', { className: 'planning__row' }, createElement('span', { text: code }), createElement('div', { className: 'planning__track' }, bars[index]))), cursor);
  byId('planning').append(
    createElement('div', { className: 'planning__head' }, createElement('span'), createElement('div', { className: 'planning__months' }, ...MONTHS.map((text) => createElement('span', { text })))),
    body,
  );

  function show(now) {
    let active = 0;
    TRIALS.forEach(([, from, to], index) => {
      const isActive = now >= from && now <= to;
      active += isActive;
      bars[index].classList.toggle('is-active', isActive);
      bars[index].classList.toggle('is-past', now > to);
    });
    cursor.style.setProperty('--now', `${now * 100}%`);
    cursor.style.setProperty('--shift', `${now * 100}%`); // L’étiquette ne sort jamais du planning.
    label.textContent = `${MONTHS[Math.min(Math.floor(now * 12), 11)]} : ${active === 0 ? 'aucun essai' : Format.plural(active, 'essai')} en cours`;
  }

  let isGuided = false; // Le visiteur a pris la main.
  body.addEventListener('pointermove', (event) => {
    isGuided = true;
    const box = cursor.getBoundingClientRect();
    show(Math.min(Math.max((event.clientX - box.left) / box.width, 0), 1));
  });

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    show(REST);
    return;
  }
  let start = null;
  function sweep(time) {
    if (isGuided) return;
    start ??= time;
    const progress = Math.min((time - start) / SWEEP_MS, 1);
    show(REST * (1 - (1 - progress) ** 3));
    if (progress < 1) requestAnimationFrame(sweep);
  }
  requestAnimationFrame(sweep);
})();
