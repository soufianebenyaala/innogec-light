/* Jauge de la proposition B : une arche du logo, qui se remplit. */
const Brand = {
  createGauge(label) {
    const value = Dom.createElement('strong');
    const node = Dom.createElement('div', { className: 'gauge' }, value, Dom.createElement('small', { text: label }));
    node.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 96 82" aria-hidden="true"><path d="M12 82V48a36 36 0 0 1 72 0v34"/><path pathLength="1" d="M12 82V48a36 36 0 0 1 72 0v34"/></svg>');
    return { node, value, setRatio: (ratio) => node.style.setProperty('--ratio', ratio) };
  },
};
