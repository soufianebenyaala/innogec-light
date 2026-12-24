/* Outils de mouvement communs au site et à la console. Sans effet si le système demande moins d’animations. */
const Motion = (() => {
  const canMove = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  const hasPointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const running = new WeakMap(); // Comptage en cours pour chaque élément.

  const easeOut = (progress) => 1 - (1 - progress) ** 3;

  /* Fait défiler un nombre de `from` à `to`. `format` transforme la valeur en texte. */
  function count(node, { from = 0, to, duration = 900, format = String }) {
    cancelAnimationFrame(running.get(node));
    if (!canMove || from === to) {
      node.textContent = format(to);
      return;
    }
    let start = null;
    function step(time) {
      start ??= time;
      const progress = Math.min((time - start) / duration, 1);
      node.textContent = format(Math.round(from + (to - from) * easeOut(progress)));
      if (progress < 1) running.set(node, requestAnimationFrame(step));
    }
    node.textContent = format(from);
    running.set(node, requestAnimationFrame(step));
  }

  /* Rejoue l’animation CSS portée par une classe. */
  function replay(node, className) {
    node.classList.remove(className);
    void node.offsetWidth; // Force le navigateur à repartir du début.
    node.classList.add(className);
  }

  /* Appelle `callback(élément)` une seule fois, quand l’élément entre à l’écran. */
  function onceVisible(nodes, callback, options) {
    const observer = new IntersectionObserver((entries) => {
      entries.filter(({ isIntersecting }) => isIntersecting).forEach(({ target }) => {
        observer.unobserve(target);
        callback(target);
      });
    }, options);
    nodes.forEach((node) => observer.observe(node));
  }

  /* Regroupe les appels : au plus un par image affichée. */
  function perFrame(callback) {
    let isScheduled = false;
    return () => {
      if (isScheduled) return;
      isScheduled = true;
      requestAnimationFrame(() => {
        isScheduled = false;
        callback();
      });
    };
  }

  /* Coche tracée au trait, pour les confirmations. */
  function createCheckMark(className) {
    const mark = Dom.createElement('span', { className, attributes: { 'aria-hidden': 'true' } }, Icons.create('check'));
    mark.querySelector('path').setAttribute('pathLength', '1');
    return mark;
  }

  return { canMove, hasPointer, count, replay, onceVisible, perFrame, createCheckMark };
})();
