/* Page de connexion de démonstration. */
(() => {
  'use strict';

  const { byId, createElement } = Dom;
  const form = byId('login-form');
  // Seules les pages de la console sont acceptées comme destination.
  const next = new URLSearchParams(window.location.search).get('next');
  const isSafeNext = /^(admin\/)?[a-z-]+\.html(\?[\w=&-]*)?$/.test(next || '');

  function open(account) {
    const matchesRole = isSafeNext && next.startsWith('admin/') === (account.role === 'admin');
    window.location.href = matchesRole && !next.startsWith('login') ? next : Auth.homeFor(account);
  }

  const validator = Validation.bind(form, {
    email: Validation.email,
    password: Validation.required('Indiquez votre mot de passe.'),
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!validator.validateAll()) return;
    const account = Auth.login(form.elements.email.value, form.elements.password.value);
    if (account) {
      open(account);
      return;
    }
    byId('login-status').textContent = 'E-mail ou mot de passe incorrect. Utilisez l’un des comptes de démonstration.';
    form.elements.password.select();
  });
  form.addEventListener('input', () => { byId('login-status').textContent = ''; });

  const LABELS = { customer: 'Client', admin: 'Administration' };
  byId('demo-accounts').append(...Auth.accounts.map((account) => {
    const button = createElement('button', { className: 'button button--outline', text: 'Remplir', attributes: { type: 'button', 'aria-label': `Remplir avec le compte ${LABELS[account.role]}` } });
    button.addEventListener('click', () => {
      form.elements.email.value = account.email;
      form.elements.password.value = account.password;
      validator.clear();
      byId('login-status').textContent = '';
      byId('login-submit').focus();
    });
    return createElement('li', {},
      createElement('div', {}, createElement('strong', { text: LABELS[account.role] }), createElement('span', { text: account.email }), createElement('span', { text: account.password })),
      button);
  }));
  Icons.hydrate();
})();
