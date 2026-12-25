/* Réactions au pointeur : lumière et légère inclinaison des cartes, profondeur du hero. */
(() => {
  'use strict';

  if (!Motion.canMove || !Motion.hasPointer) return;

  const MAX_TILT = 3; // Degrés

  document.querySelectorAll('.plan, .benefit, .feature').forEach((card) => {
    const isTilting = card.matches('.plan');
    card.addEventListener('pointermove', (event) => {
      const box = card.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width;
      const y = (event.clientY - box.top) / box.height;
      card.style.setProperty('--pointer-x', `${x * 100}%`);
      card.style.setProperty('--pointer-y', `${y * 100}%`);
      if (!isTilting) return;
      card.style.setProperty('--tilt-x', `${(0.5 - y) * MAX_TILT * 2}deg`);
      card.style.setProperty('--tilt-y', `${(x - 0.5) * MAX_TILT * 2}deg`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.removeProperty('--tilt-x');
      card.style.removeProperty('--tilt-y');
    });
  });

  /* Les plans du décor se déplacent plus ou moins selon leur profondeur (variable --depth en CSS). */
  const hero = Dom.byId('accueil');
  hero.addEventListener('pointermove', (event) => {
    const box = hero.getBoundingClientRect();
    hero.style.setProperty('--shift-x', ((event.clientX - box.left) / box.width - 0.5) * 2);
    hero.style.setProperty('--shift-y', ((event.clientY - box.top) / box.height - 0.5) * 2);
  });
  hero.addEventListener('pointerleave', () => {
    hero.style.setProperty('--shift-x', 0);
    hero.style.setProperty('--shift-y', 0);
  });
})();
