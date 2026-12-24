/* Profil du client, modifiable et enregistré dans ce navigateur. */
(() => {
  'use strict';

  const { byId } = Dom;
  const { account } = Shell;
  const form = byId('profile-form');
  const FIELDS = ['fullName', 'organization', 'email', 'phone', 'address', 'country'];

  const validator = Validation.bind(form, {
    fullName: Validation.required('Indiquez le nom du contact.'),
    organization: Validation.required('Indiquez le nom de votre organisation.'),
    email: Validation.email,
    phone: Validation.phone,
    country: Validation.required('Indiquez votre pays.'),
  });

  function fill() {
    const profile = Requests.profile(account);
    FIELDS.forEach((name) => { form.elements[name].value = profile[name] || ''; });
    validator.clear();
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!validator.validateAll(byId('profile-status'))) return;
    const values = Object.fromEntries(FIELDS.map((name) => [name, form.elements[name].value.trim()]));
    await Shell.run(() => Requests.saveProfile(account, values), 'Votre profil est enregistré.');
  });
  byId('profile-cancel').addEventListener('click', fill);

  // Le formulaire n’est rempli qu’à l’ouverture, pour ne pas effacer une saisie en cours.
  let isFilled = false;
  Shell.start({
    render() {
      if (isFilled) return;
      fill();
      isFilled = true;
    },
  });
})();
