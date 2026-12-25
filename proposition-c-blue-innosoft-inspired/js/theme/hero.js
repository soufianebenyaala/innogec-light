/*
 * Hero de la proposition C : un tableau de bord d’essais. Le curseur traverse l’année, puis suit le pointeur.
 * Chiffres, barres et courbe viennent tous des mêmes essais fictifs.
 */
(() => {
  'use strict';

  const { byId, createElement } = Dom;
  const MONTHS = ['Janv.', 'Févr.', 'Mars', 'Avr.', 'Mai', 'Juin', 'Juil.', 'Août', 'Sept.', 'Oct.', 'Nov.', 'Déc.'];
  // Début et fin en part de l’année ; `target` : participants à inclure, à rythme régulier.
  const TRIALS = [
    { code: 'CARDIO-01', from: 0.02, to: 0.55, target: 64 },
    { code: 'ONCO-07', from: 0.14, to: 0.82, target: 90 },
    { code: 'NEURO-12', from: 0.3, to: 0.64, target: 72 },
    { code: 'PEDIA-03', from: 0.46, to: 0.96, target: 48 },
    { code: 'DERMA-09', from: 0.6, to: 0.9, target: 40 },
  ];
  const REST = 0.52;
  const SWEEP_MS = 2600;
  const CHART_STEPS = 48;

  SiteTheme.init();

  const clamp = (value) => Math.min(Math.max(value, 0), 1);
  const doneRatio = ({ from, to }, now) => clamp((now - from) / (to - from));
  const included = (now) => TRIALS.reduce((sum, trial) => sum + trial.target * doneRatio(trial, now), 0);
  const monthlyRate = (now) => included(now) - included(now - 1 / 12);
  const monthName = (now) => MONTHS[Math.min(Math.floor(now * 12), 11)];

  /* ---------- Chiffres ---------- */

  const kpis = ['Essais en cours', 'Participants inclus', 'Inclusions sur un mois'].map((label) => {
    const value = createElement('strong');
    byId('cockpit-kpis').append(createElement('div', { className: 'kpi' }, value, createElement('span', { text: label })));
    return value;
  });

  /* ---------- Planning ---------- */

  const bars = TRIALS.map(({ from, to }) => {
    const bar = createElement('span', { className: 'planning__bar' });
    bar.style.setProperty('--from', `${from * 100}%`);
    bar.style.setProperty('--length', `${(to - from) * 100}%`);
    return bar;
  });
  const cursor = createElement('div', { className: 'planning__cursor' }, createElement('span'));
  byId('planning').append(
    createElement('div', { className: 'planning__head' }, createElement('span'),
      createElement('div', { className: 'planning__months' }, ...MONTHS.map((text) => createElement('span', { text })))),
    createElement('div', { className: 'planning__body' },
      ...TRIALS.map(({ code }, index) => createElement('div', { className: 'planning__row' },
        createElement('span', { text: code }), createElement('div', { className: 'planning__track' }, bars[index]))), cursor),
  );

  /* ---------- Courbe des inclusions ---------- */

  const samples = Array.from({ length: CHART_STEPS + 1 }, (item, index) => monthlyRate(index / CHART_STEPS));
  const top = Math.max(...samples) * 1.25;
  const heightOf = (rate) => 100 - (rate / top) * 100;
  const line = samples.map((rate, index) => `${index ? 'L' : 'M'}${(index / CHART_STEPS) * 100} ${heightOf(rate).toFixed(2)}`).join('');
  const point = createElement('span', { className: 'cockpit__point' });
  const chart = byId('cockpit-chart');
  chart.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path class="area" d="${line}L100 100L0 100Z"/><path class="line" d="${line}"/></svg>`);
  chart.append(createElement('span', { className: 'cockpit__label', text: 'Inclusions sur un mois' }), point);

  /* ---------- Prochaine clôture ---------- */

  const closing = createElement('strong');
  byId('next-closing').append(
    createElement('span', { className: 'chip-card__icon' }, Icons.create('flag')),
    createElement('div', {}, createElement('small', { text: 'Prochaine clôture' }), closing),
  );

  /* ---------- Affichage ---------- */

  function show(now) {
    const active = TRIALS.filter(({ from, to }) => now >= from && now <= to);
    const values = [active.length, Math.round(included(now)), Math.round(monthlyRate(now))];
    kpis.forEach((node, index) => { node.textContent = values[index]; });
    TRIALS.forEach((trial, index) => bars[index].style.setProperty('--done', doneRatio(trial, now)));
    [cursor, point].forEach((node) => node.style.setProperty('--now', `${now * 100}%`));
    point.style.setProperty('--y', `${heightOf(monthlyRate(now))}%`);
    const next = active.sort((a, b) => a.to - b.to)[0];
    closing.textContent = next ? `${next.code}, ${monthName(next.to).toLowerCase()}` : 'Aucune en cours';
  }

  let isGuided = false; // Le visiteur a pris la main.
  document.querySelector('.cockpit__window').addEventListener('pointermove', (event) => {
    const box = cursor.getBoundingClientRect();
    if (event.clientX < box.left) return;
    isGuided = true;
    show(clamp((event.clientX - box.left) / box.width));
  });

  if (!Motion.canMove) {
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
  show(0);
  setTimeout(() => requestAnimationFrame(sweep), 500);
})();
