/* Formulaire de contact. Démonstration : la confirmation est locale, rien n’est envoyé. */
(() => {
  'use strict';

  const { byId, fillSelect } = Dom;
  const form = byId('contact-form');
  const done = byId('contact-done');

  fillSelect(form.elements.contactTopic, INNOGEC_CONFIG.contactTopics);

  const RULES = {
    contactName: Validation.required('Indiquez votre nom.'),
    contactEmail: Validation.email,
    contactMessage: Validation.required('Écrivez votre message.'),
  };
  const validator = Validation.bind(form, RULES);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!validator.validateAll(byId('contact-status'))) return;
    byId('contact-done-text').textContent = `Merci ${form.elements.contactName.value.trim()}. Démonstration : votre message n’a pas été envoyé et aucun e-mail n’est parti.`;
    form.hidden = true;
    done.hidden = false;
    byId('contact-done-title').focus();
    form.reset();
  });

  byId('contact-again').addEventListener('click', () => {
    done.hidden = true;
    form.hidden = false;
    form.elements.contactName.focus();
  });

  // Depuis la carte Entreprise, le sujet est déjà choisi.
  document.querySelector('[data-plan="entreprise"] .button').addEventListener('click', () => {
    [, form.elements.contactTopic.value] = INNOGEC_CONFIG.contactTopics;
  });
})();
