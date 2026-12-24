/* Règles de saisie communes. Chaque règle reçoit la valeur nettoyée et le champ, et renvoie un message ou ''. */
const Validation = (() => {
  const { setFieldError } = Dom;

  const required = (message) => (value) => (value ? '' : message);

  function email(value) {
    if (!value) return 'Indiquez votre e-mail professionnel.';
    return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(value)
      ? '' : 'Vérifiez le format, par exemple nom@organisation.fr.';
  }

  function phone(value) {
    if (!value) return '';
    const digits = value.replace(/\D/g, '').length;
    return /^\+?[\d\s().-]+$/.test(value) && digits >= 8 && digits <= 15
      ? '' : 'Saisissez 8 à 15 chiffres, par exemple +33 1 23 45 67 89.';
  }

  /* Relie un formulaire à ses règles : { nomDuChamp: règle }. */
  function bind(form, rules) {
    const messageFor = (name) => rules[name](form.elements[name].value.trim(), form.elements[name]);

    function validateField(name) {
      const message = messageFor(name);
      setFieldError(form.elements[name], message);
      return !message;
    }

    /* Affiche toutes les erreurs et place le curseur sur la première. */
    function validateAll(status) {
      const invalid = Object.keys(rules).filter((name) => !validateField(name));
      if (status) {
        status.textContent = invalid.length === 0 ? '' : invalid.length === 1
          ? 'Un champ est à corriger avant de continuer.'
          : `${invalid.length} champs sont à corriger avant de continuer.`;
      }
      if (invalid.length) form.elements[invalid[0]].focus();
      return invalid.length === 0;
    }

    function clear() {
      Object.keys(rules).forEach((name) => setFieldError(form.elements[name], ''));
    }

    Object.keys(rules).forEach((name) => {
      const field = form.elements[name];
      field.addEventListener('change', () => validateField(name));
      field.addEventListener('input', () => {
        if (field.hasAttribute('aria-invalid')) validateField(name);
      });
    });

    return { validateField, validateAll, clear, isValid: (name) => !messageFor(name) };
  }

  return { required, email, phone, bind };
})();
