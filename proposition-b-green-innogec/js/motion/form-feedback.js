/* Retour visuel des formulaires : champ correct, dépôt de fichier. Les règles de saisie restent dans validation.js. */
(() => {
  'use strict';

  /* Un champ contrôlé et correct reçoit une coche. */
  function mark(field) {
    if (!field.matches?.('.field [aria-describedby*="-error"]:not([type="checkbox"], [type="file"])')) return;
    const isValid = field.value.trim() !== '' && !field.hasAttribute('aria-invalid');
    field.closest('.field').classList.toggle('is-valid', isValid);
  }
  ['change', 'input'].forEach((type) => document.addEventListener(type, ({ target }) => mark(target)));
  document.addEventListener('reset', ({ target }) => {
    target.querySelectorAll('.is-valid').forEach((node) => node.classList.remove('is-valid'));
  });

  /* Logo : la zone entière accepte un fichier, le champ natif gère le dépôt. */
  const zone = document.querySelector('.logo-drop');
  if (!zone) return;
  const setDragging = (isDragging) => zone.classList.toggle('is-dragging', isDragging);
  zone.addEventListener('dragenter', () => setDragging(true));
  ['dragleave', 'drop'].forEach((type) => zone.addEventListener(type, () => setDragging(false)));
})();
