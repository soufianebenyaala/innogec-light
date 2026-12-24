/* Petits utilitaires d’affichage partagés par le site et la console. */
const Dom = (() => {
  const byId = (id) => document.getElementById(id);

  /* createElement('p', { className, text, attributes }, ...enfants) ; les enfants vides sont ignorés. */
  function createElement(tag, { className, text, attributes = {} } = {}, ...children) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    Object.entries(attributes).forEach(([name, value]) => node.setAttribute(name, value));
    node.append(...children.filter(Boolean));
    return node;
  }

  /* Remplit une liste <dl> ; les lignes sans valeur sont omises. */
  function fillSummary(list, rows) {
    list.replaceChildren(...rows.filter(([, value]) => value).map(([term, value]) => (
      createElement('div', {}, createElement('dt', { text: term }), createElement('dd', { text: value }))
    )));
  }

  /* Affiche ou efface le message lié à un champ (élément « <id>-error »). */
  function setFieldError(field, message) {
    byId(`${field.id}-error`).textContent = message;
    if (message) field.setAttribute('aria-invalid', 'true');
    else field.removeAttribute('aria-invalid');
  }

  function fillSelect(select, options) {
    select.append(...options.map((option) => (
      typeof option === 'string' ? new Option(option, option) : new Option(option.label, option.value)
    )));
  }

  function downloadBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = createElement('a', { attributes: { href: url, download: name } });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return { byId, createElement, fillSummary, setFieldError, fillSelect, downloadBlob };
})();
