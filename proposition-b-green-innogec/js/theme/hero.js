/* Hero de la proposition B : le calendrier de visites se remplit, puis suit le pointeur. Les cartes flottantes suivent. */
(() => {
  'use strict';

  const { byId, createElement } = Dom;
  const VISITS = ['Sélect.', 'J0', 'J7', 'J30', 'M3', 'M6', 'Fin'];
  // Décalage de chaque participant par rapport au calendrier : tous n’avancent pas au même rythme.
  const PARTICIPANTS = [1, 0, 0, -1, 0, -2, -1];
  const START = 3;
  const TOTAL = PARTICIPANTS.length * VISITS.length;

  SiteTheme.init();

  /* ---------- Chiffres clés, tirés de la configuration des plans ---------- */

  const figures = { 'stat-plans': INNOGEC_CONFIG.plans.length, 'stat-trials': Pricing.findPlan('pro').limits.trials };
  Object.entries(figures).forEach(([id, value]) => {
    byId(id).textContent = value;
    byId(id).dataset.count = value;
  });

  /* ---------- Calendrier ---------- */

  const count = createElement('span', { className: 'schedule__count' });
  const heads = VISITS.map((label) => createElement('span', { className: 'schedule__label schedule__column', text: label }));
  const rows = PARTICIPANTS.map((offset, index) => ({
    offset,
    name: `P-0${index + 1}`,
    visits: VISITS.map(() => createElement('span', { className: 'visit' })),
  }));
  const grid = createElement('div', { className: 'schedule__grid' },
    createElement('span'), ...heads,
    ...rows.flatMap(({ name, visits }) => [createElement('span', { className: 'schedule__label', text: name }), ...visits]));
  byId('schedule').append(createElement('div', { className: 'schedule__head' }, createElement('strong', { text: 'CARDIO-01' }), count), grid);

  /* ---------- Cartes flottantes ---------- */

  const ringValue = createElement('strong');
  const ring = createElement('div', { className: 'ring' }, ringValue);
  ring.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 78 78"><circle cx="39" cy="39" r="33"/><circle cx="39" cy="39" r="33" pathLength="1"/></svg>');
  byId('visit-ring').append(ring, createElement('small', { text: 'visites faites' }));

  const nextVisit = createElement('strong');
  byId('next-visit').append(
    createElement('span', { className: 'next-visit__icon' }, Icons.create('clock')),
    createElement('div', {}, createElement('small', { text: 'Prochaine visite' }), nextVisit),
  );

  /* ---------- Affichage ---------- */

  let shownRatio = 0;

  function show(current) {
    let done = 0;
    let next = null;
    rows.forEach(({ offset, name, visits }) => {
      const reached = Math.min(Math.max(current + offset, 0), VISITS.length - 1);
      visits.forEach((visit, index) => {
        visit.classList.toggle('is-done', index < reached);
        visit.classList.toggle('is-now', index === reached);
      });
      done += reached;
      if (!next && reached < VISITS.length - 1) next = `${name}, ${VISITS[reached + 1]}`;
    });
    heads.forEach((head, index) => head.classList.toggle('is-now', index === current));
    count.textContent = `${done} visites sur ${TOTAL}`;
    nextVisit.textContent = next ?? 'Calendrier terminé';

    const ratio = Math.round((done / TOTAL) * 100);
    ring.style.setProperty('--ratio', ratio / 100);
    Motion.count(ringValue, { from: shownRatio, to: ratio, duration: 500, format: (value) => `${value} %` });
    shownRatio = ratio;
  }

  let isGuided = false; // Le visiteur a pris la main.
  let shown = -1;
  grid.addEventListener('pointermove', (event) => {
    isGuided = true;
    const box = heads[0].getBoundingClientRect();
    const column = Math.floor((event.clientX - box.left) / box.width);
    if (column === shown || column < 0 || column >= VISITS.length) return;
    shown = column;
    show(column);
  });

  if (!Motion.canMove) {
    show(START);
    return;
  }
  for (let step = 0; step <= START; step += 1) {
    setTimeout(() => { if (!isGuided) show(step); }, 500 + step * 450);
  }
  show(0);
})();
