/* Petits utilitaires d’affichage partagés par toutes les pages. */
const Dom = (() => {
  const byId = (id) => document.getElementById(id);

  function createElement(tag, { className, text, attributes = {} } = {}) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
    return node;
  }

  /* Remplit une liste <dl> ; les lignes sans valeur sont omises. */
  function fillSummary(list, rows) {
    list.replaceChildren(...rows.filter(([, value]) => value).map(([term, value]) => {
      const row = createElement('div');
      row.append(createElement('dt', { text: term }), createElement('dd', { text: value }));
      return row;
    }));
  }

  /* Affiche ou efface le message lié à un champ (élément « <id>-error »). */
  function setFieldError(field, message) {
    byId(`${field.id}-error`).textContent = message;
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }

  return { byId, createElement, fillSummary, setFieldError };
})();
