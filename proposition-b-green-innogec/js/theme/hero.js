/* Hero de la proposition B : le calendrier de visites se remplit, puis suit le pointeur. */
(() => {
  'use strict';

  const { byId, createElement } = Dom;
  const VISITS = ['Sélect.', 'J0', 'J7', 'J30', 'M3', 'M6', 'Fin'];
  // Décalage de chaque participant par rapport au calendrier : tous n’avancent pas au même rythme.
  const PARTICIPANTS = [1, 0, 0, -1, 0, -2, -1];
  const START = 3;

  SiteTheme.init();

  const count = createElement('span', { className: 'schedule__count' });
  const heads = VISITS.map((label) => createElement('span', { className: 'schedule__label schedule__column', text: label }));
  const rows = PARTICIPANTS.map((offset, index) => ({
    offset,
    label: createElement('span', { className: 'schedule__label', text: `P-0${index + 1}` }),
    visits: VISITS.map(() => createElement('span', { className: 'visit' })),
  }));
  const grid = createElement('div', { className: 'schedule__grid' },
    createElement('span'), ...heads, ...rows.flatMap(({ label, visits }) => [label, ...visits]));
  byId('schedule').append(createElement('div', { className: 'schedule__head' }, createElement('strong', { text: 'CARDIO-01' }), count), grid);

  function show(current) {
    let done = 0;
    rows.forEach(({ offset, visits }) => {
      const reached = Math.min(Math.max(current + offset, 0), VISITS.length - 1);
      visits.forEach((visit, index) => {
        visit.classList.toggle('is-done', index < reached);
        visit.classList.toggle('is-now', index === reached);
      });
      done += reached;
    });
    heads.forEach((head, index) => head.classList.toggle('is-now', index === current));
    count.textContent = `${done} visites sur ${rows.length * VISITS.length}`;
  }

  grid.addEventListener('pointermove', (event) => {
    const box = heads[0].getBoundingClientRect();
    const column = Math.floor((event.clientX - box.left) / box.width);
    if (column >= 0 && column < VISITS.length) show(column);
  });

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    show(START);
    return;
  }
  for (let step = 0; step <= START; step += 1) setTimeout(() => show(step), step * 450);
})();
