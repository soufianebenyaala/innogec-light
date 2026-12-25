/*
 * Demande étape par étape. Ce script répartit l’affichage du formulaire existant :
 * les règles de saisie, le récapitulatif et l’enregistrement restent dans request-form.js.
 */
(() => {
  'use strict';

  const { byId, createElement } = Dom;
  const form = byId('request-form');
  const steps = [...form.querySelectorAll('.form-step')];
  const last = steps.length - 1;
  const labels = [...steps.map(({ dataset }) => dataset.label), 'Récapitulatif', 'Envoi'];
  const progress = byId('form-progress');
  const status = byId('form-status');
  const compact = window.matchMedia('(max-width: 1023px)');

  let current = 0;
  let furthest = 0;
  let requested = null; // Étape choisie depuis le récapitulatif.

  const isVisible = (id) => !byId(id).hidden;
  const position = () => {
    if (isVisible('request-done')) return labels.length - 1;
    return isVisible('request-review') ? steps.length : current;
  };

  /* ---------- Barre d’avancement ---------- */

  const items = labels.map((label, index) => {
    const button = createElement('button', { className: 'form-progress__button', attributes: { type: 'button' } },
      createElement('span', { className: 'form-progress__mark', attributes: { 'aria-hidden': 'true' } }),
      createElement('span', { text: label }));
    button.addEventListener('click', () => open(index));
    return createElement('li', {}, button);
  });
  progress.append(...items);

  function render() {
    const active = position();
    const isDone = isVisible('request-done');
    progress.style.setProperty('--progress', active / (labels.length - 1));
    items.forEach((item, index) => {
      item.classList.toggle('is-done', index < active || isDone);
      item.classList.toggle('is-current', index === active && !isDone);
      if (index === active) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
      item.firstElementChild.disabled = isDone || index > Math.min(furthest, last);
    });
    steps.forEach((step, index) => { step.hidden = index !== current; });
    byId('step-previous').hidden = current === 0;
    byId('step-next').hidden = current === last;
    byId('step-submit').hidden = current !== last;
  }

  /* ---------- Navigation ---------- */

  function show(index, { focus = true } = {}) {
    form.dataset.direction = index < current ? 'back' : 'forward';
    current = index;
    furthest = Math.max(furthest, index);
    status.textContent = '';
    render();
    if (!focus) return;
    // Sur petit écran, l’offre s’affiche entre la barre d’avancement et le formulaire : on va droit à l’étape.
    const target = compact.matches ? steps[index] : progress;
    if (target.getBoundingClientRect().top < 0) target.scrollIntoView();
    steps[index].querySelector('.form-step__title').focus({ preventScroll: true });
  }

  /* L’événement « change » déclenche le contrôle habituel de chaque champ. */
  function isStepValid() {
    const fields = [...steps[current].querySelectorAll('[aria-describedby*="-error"]:not([type="file"])')];
    fields.forEach((field) => field.dispatchEvent(new Event('change', { bubbles: true })));
    const invalid = fields.filter((field) => field.hasAttribute('aria-invalid'));
    if (!invalid.length) return true;
    status.textContent = invalid.length === 1
      ? 'Un champ est à corriger avant de continuer.'
      : `${invalid.length} champs sont à corriger avant de continuer.`;
    invalid[0].focus();
    return false;
  }

  function open(index) {
    if (isVisible('request-review')) {
      requested = index;
      byId('review-edit').click();
    } else if (index < current || (index > current && isStepValid())) show(index);
  }

  byId('step-previous').addEventListener('click', () => show(current - 1));
  byId('step-next').addEventListener('click', () => open(current + 1));

  /* Entrée dans un champ : on passe à l’étape suivante, sans envoyer un formulaire incomplet. */
  form.parentElement.addEventListener('submit', (event) => {
    if (current === last) return;
    event.preventDefault();
    event.stopPropagation();
    open(current + 1);
  }, true);

  /* Après le contrôle complet : ouvrir l’étape qui contient la première erreur. */
  form.addEventListener('submit', () => {
    const invalid = form.querySelector('[aria-invalid="true"]:not([type="file"])');
    const index = steps.findIndex((step) => step.contains(invalid));
    if (index === -1 || index === current) return;
    const message = status.textContent;
    show(index, { focus: false });
    status.textContent = message;
    invalid.focus();
  });

  /* request-form.js affiche ou masque les trois écrans : on suit ses changements. */
  const observer = new MutationObserver(() => {
    if (isVisible('request-done')) {
      current = 0;
      furthest = 0;
    } else if (isVisible('request-layout')) {
      show(requested ?? 0, { focus: requested !== null });
    }
    requested = null;
    render();
  });
  ['request-layout', 'request-review', 'request-done'].forEach((id) => observer.observe(byId(id), { attributeFilter: ['hidden'] }));

  render();
})();
