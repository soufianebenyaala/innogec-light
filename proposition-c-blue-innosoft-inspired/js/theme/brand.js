/* Jauge de la proposition C : l’anneau du logo, qui se referme. */
const Brand = {
  createGauge(label) {
    const value = Dom.createElement('strong');
    const node = Dom.createElement('div', { className: 'gauge' }, value, Dom.createElement('small', { text: label }));
    node.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="38"/><circle pathLength="1" cx="48" cy="48" r="38"/></svg>');
    return { node, value, setRatio: (ratio) => node.style.setProperty('--ratio', ratio) };
  },
};
