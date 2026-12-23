(() => {
  'use strict';

  const config = INNOGEC_CONFIG;
  const { plans, pricing, simulator } = config;
  const { byId, createElement, fillSummary, setFieldError } = Dom;

  /* Source unique de vérité : le plan est toujours déduit des volumes. */
  const state = {
    trials: simulator.defaults.trials,
    users: simulator.defaults.users,
    requestType: 'contact',
    logoUrl: null,
    logoName: '',
    hasChosen: false,
  };

  /* ---------- Règles de plan et de prix ---------- */

  const isWithin = (value, limit) => limit === null || value <= limit;

  function recommendPlan(trials, users) {
    return plans.find((plan) => isWithin(trials, plan.limits.trials) && isWithin(users, plan.limits.users));
  }

  function formatPrice(plan) {
    if (plan.onQuote) return pricing.onQuote;
    if (plan.monthlyPrice === null) return `${pricing.placeholder} ${pricing.period}`;
    const amount = new Intl.NumberFormat('fr-FR', {
      style: 'currency', currency: pricing.currency, maximumFractionDigits: 2, minimumFractionDigits: 0,
    }).format(plan.monthlyPrice);
    return `${amount} ${pricing.period}`;
  }

  const isPricePending = (plan) => !plan.onQuote && plan.monthlyPrice === null;

  const plural = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`;
  const volumesText = () => `${plural(state.trials, 'essai')} · ${plural(state.users, 'utilisateur')}`;

  function describeLimits(plan) {
    if (plan.limits.trials !== null) {
      return [`Jusqu’à ${plural(plan.limits.trials, 'essai')}`, `Jusqu’à ${plural(plan.limits.users, 'utilisateur')}`];
    }
    const previous = plans[plans.indexOf(plan) - 1];
    return [`Au-delà de ${plural(previous.limits.trials, 'essai')} ou ${plural(previous.limits.users, 'utilisateur')}`];
  }

  /* Explique la recommandation : quelle limite du plan inférieur est dépassée ? */
  function explainRecommendation(plan) {
    const previous = plans[plans.indexOf(plan) - 1];
    if (!previous) return `Vos volumes tiennent dans les limites du plan ${plan.name}.`;
    const exceeded = [];
    if (!isWithin(state.trials, previous.limits.trials)) exceeded.push(plural(previous.limits.trials, 'essai'));
    if (!isWithin(state.users, previous.limits.users)) exceeded.push(plural(previous.limits.users, 'utilisateur'));
    return `Vous dépassez la limite du plan ${previous.name} : ${exceeded.join(' et ')}.`;
  }

  /* ---------- Cartes des plans ---------- */

  function replayAnimation(node, className) {
    node.classList.remove(className);
    void node.offsetWidth; // Force le navigateur à repartir du début.
    node.classList.add(className);
  }

  function createList(className, items) {
    const list = createElement('ul', { className });
    items.forEach((text) => list.append(createElement('li', { text })));
    return list;
  }

  /* Plus le plan est grand, plus la lampe éclaire de personnes. */
  const lampSpread = (plan) => `${12 + (plans.indexOf(plan) / (plans.length - 1)) * 38}%`;

  function createPlanLamp(plan) {
    const lamp = createElement('div', { className: 'lamp', attributes: { 'aria-hidden': 'true' } });
    lamp.style.setProperty('--spread', lampSpread(plan));
    const size = plans.length * 2 - 1;
    const reach = plans.indexOf(plan);
    for (let index = 0; index < size; index += 1) {
      const isLit = Math.abs(index - (size - 1) / 2) <= reach;
      lamp.append(createElement('span', { className: `person${isLit ? ' is-lit' : ''}` }));
    }
    return lamp;
  }

  function createPlanCard(plan) {
    const card = createElement('article', {
      className: `plan${plan.highlighted ? ' plan--highlighted' : ''}`,
      attributes: { 'data-plan': plan.id, 'data-spotlight': '' },
    });

    const head = createElement('div', { className: 'plan__head' });
    head.append(createElement('h3', { text: plan.name }));
    if (plan.highlighted) head.append(createElement('span', { className: 'tag', text: 'Recommandé' }));

    const price = createElement('p', { className: 'plan__price', text: formatPrice(plan) });
    const priceNote = createElement('p', {
      className: 'plan__note',
      text: isPricePending(plan) ? pricing.placeholderNote : 'Selon votre périmètre',
    });
    if (!isPricePending(plan) && !plan.onQuote) priceNote.textContent = 'Par instance';

    const cta = createElement('a', {
      className: `button ${plan.highlighted ? 'button--primary' : 'button--outline'}`,
      text: plan.cta,
      attributes: { href: '#demande' },
    });
    cta.addEventListener('click', () => choosePlan(plan));

    card.append(
      createPlanLamp(plan),
      head,
      createList('plan__limits', describeLimits(plan)),
      price,
      priceNote,
      createList('plan__features', plan.features),
      cta,
      createElement('p', { className: 'plan__selected', text: 'Correspond à votre simulation' }),
    );
    return card;
  }

  function choosePlan(plan) {
    // Les volumes déjà simulés sont conservés s’ils correspondent à ce plan.
    const matchesSimulation = state.hasChosen && recommendPlan(state.trials, state.users) === plan;
    if (!matchesSimulation) Object.assign(state, plan.preset);
    state.hasChosen = true;
    setRequestType(plan.requestType);
    renderOffer();
  }

  /* ---------- Simulateur ---------- */

  const VOLUMES = ['trials', 'users'];

  function setVolume(name, rawValue) {
    const value = Math.round(Number(rawValue));
    if (rawValue === '' || !Number.isFinite(value)) return;
    state[name] = Math.min(Math.max(value, simulator.min), simulator.inputMax);
    state.hasChosen = true;
    renderOffer();
  }

  function createSliderMarks(name) {
    const span = simulator.sliderMax - simulator.min;
    return plans
      .filter((plan) => plan.limits[name] !== null)
      .map((plan) => {
        const mark = createElement('span', { text: String(plan.limits[name]) });
        mark.style.setProperty('--position', (plan.limits[name] - simulator.min) / span);
        return mark;
      });
  }

  /* Une silhouette ou un dossier par unité, jusqu’au maximum du curseur. */
  const crowds = {};

  function createCrowd(name) {
    const marks = Array.from({ length: simulator.sliderMax }, () => createElement('span'));
    byId(`${name}-crowd`).append(...marks);
    crowds[name] = { marks, lit: 0 };
  }

  function renderCrowd(name) {
    const crowd = crowds[name];
    const target = Math.min(state[name], crowd.marks.length);
    const start = Math.min(crowd.lit, target);
    const end = Math.max(crowd.lit, target);
    const step = Math.min(6, 500 / Math.max(end - start, 1));
    for (let index = start; index < end; index += 1) {
      const order = target > crowd.lit ? index - start : end - 1 - index;
      crowd.marks[index].style.transitionDelay = `${Math.round(order * step)}ms`;
      crowd.marks[index].classList.toggle('is-lit', index < target);
    }
    crowd.lit = target;
    const overflow = state[name] - crowd.marks.length;
    byId(`${name}-overflow`).textContent = overflow > 0 ? `+ ${overflow}` : '';
  }

  function initSimulator() {
    VOLUMES.forEach((name) => {
      createCrowd(name);
      const range = byId(`${name}-range`);
      const number = byId(`${name}-number`);
      Object.assign(range, { min: simulator.min, max: simulator.sliderMax });
      Object.assign(number, { min: simulator.min, max: simulator.inputMax });
      range.addEventListener('input', () => setVolume(name, range.value));
      number.addEventListener('input', () => setVolume(name, number.value));
      number.addEventListener('change', () => { number.value = state[name]; });
      byId(`${name}-marks`).append(...createSliderMarks(name));
    });
    byId('simulator-continue').addEventListener('click', () => {
      state.hasChosen = true;
      setRequestType('purchase');
      renderOffer();
    });
  }

  function renderVolumeInputs() {
    VOLUMES.forEach((name) => {
      const range = byId(`${name}-range`);
      const number = byId(`${name}-number`);
      range.value = state[name];
      const ratio = (Number(range.value) - simulator.min) / (simulator.sliderMax - simulator.min);
      range.style.setProperty('--fill', `${ratio * 100}%`);
      // Ne pas réécrire le champ pendant la frappe (ex. saisie provisoire hors limites).
      if (document.activeElement !== number) number.value = state[name];
      renderCrowd(name);
    });
  }

  /* Met à jour tout ce qui dépend du plan : cartes, simulateur et formulaire. */
  function renderOffer() {
    const plan = recommendPlan(state.trials, state.users);
    renderVolumeInputs();

    const resultPlan = byId('result-plan');
    if (resultPlan.textContent !== plan.name) {
      resultPlan.textContent = plan.name;
      replayAnimation(resultPlan, 'is-new');
    }
    byId('result').style.setProperty('--spread', lampSpread(plan));
    byId('result-volumes').textContent = volumesText();
    byId('result-price').textContent = formatPrice(plan);
    byId('result-price-note').textContent = isPricePending(plan) ? pricing.placeholderNote : '';
    byId('result-reason').textContent = explainRecommendation(plan);

    byId('offer-plan').textContent = plan.name;
    byId('offer-details').textContent = `${volumesText()} · ${formatPrice(plan)}`;

    document.querySelectorAll('[data-plan]').forEach((card) => {
      card.classList.toggle('is-selected', state.hasChosen && card.dataset.plan === plan.id);
    });
    renderBehaviorNotes(plan);
    renderCheckout();
  }

  /* ---------- Formulaire : type de demande et options ---------- */

  const form = byId('request-form');

  function setRequestType(type) {
    state.requestType = type;
    form.elements.requestType.value = type;
    const isPurchase = type === 'purchase';
    document.querySelectorAll('[data-purchase-only]').forEach((section) => {
      section.hidden = !isPurchase;
      // Un fieldset désactivé est exclu de la validation et des données.
      if (section.tagName === 'FIELDSET') section.disabled = !isPurchase;
    });
    byId('request-layout').classList.toggle('is-contact', !isPurchase);
    byId('request-hint').textContent = config.requestTypes[type].hint;
    byId('form-status').textContent = '';
    renderProgress();
    showForm();
  }

  /* Une demande d’achat passe par le paiement, sauf si le plan est sur devis. */
  const needsPayment = () => state.requestType === 'purchase' && !recommendPlan(state.trials, state.users).onQuote;

  function renderCheckout() {
    const type = config.requestTypes[state.requestType];
    byId('submit-button').textContent = needsPayment() ? type.checkoutLabel : type.submitLabel;
    if (!byId('request-layout').hidden) byId('checkout-steps').hidden = !needsPayment();
  }

  function fillSelect(id, options) {
    byId(id).append(...options.map((option) => (
      typeof option === 'string' ? new Option(option, option) : new Option(option.label, option.value)
    )));
  }

  function createBehaviorOption(behavior) {
    const label = createElement('label', { className: 'check' });
    const input = createElement('input', {
      attributes: { type: 'checkbox', name: behavior.id, id: behavior.id, 'aria-describedby': `${behavior.id}-note` },
    });
    const text = createElement('span');
    text.append(
      createElement('span', { text: behavior.label }),
      createElement('small', { attributes: { id: `${behavior.id}-note` } }),
    );
    label.append(input, text);
    return label;
  }

  function renderBehaviorNotes(currentPlan) {
    config.form.behaviors.forEach((behavior) => {
      const required = plans.find((plan) => plan.id === behavior.fromPlan);
      const included = plans.indexOf(currentPlan) >= plans.indexOf(required);
      byId(`${behavior.id}-note`).textContent = included
        ? `Prévu dans votre plan ${currentPlan.name}`
        : `Prévu à partir du plan ${required.name}, à confirmer avec un commercial`;
    });
  }

  /* ---------- Formulaire : aperçu et logo ---------- */

  const textValue = (name) => form.elements[name].value.trim();
  const isChecked = (name) => form.elements[name].checked;

  function renderFormPreview() {
    byId('color-value').textContent = textValue('color').toUpperCase();
    InstancePreview.render(byId('form-preview'), {
      name: textValue('instanceName'),
      language: textValue('language'),
      trialLabel: textValue('trialLabel'),
      patientLabel: textValue('patientLabel'),
      visitLabel: textValue('visitLabel'),
      mandatoryCriteria: isChecked('mandatoryCriteria'),
      visitAlerts: isChecked('visitAlerts'),
      preBilling: isChecked('preBilling'),
      color: textValue('color'),
      dateFormat: textValue('dateFormat'),
      logoUrl: state.logoUrl,
    });
  }

  function clearLogo() {
    if (state.logoUrl) URL.revokeObjectURL(state.logoUrl);
    state.logoUrl = null;
    state.logoName = '';
    form.elements.logo.value = '';
    byId('logo-preview').hidden = true;
    byId('logo-image').removeAttribute('src');
    renderFormPreview();
  }

  function isReadableImage(url) {
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(true);
      image.onerror = () => resolve(false);
      image.src = url;
    });
  }

  async function handleLogoChange() {
    const input = form.elements.logo;
    const file = input.files[0];
    if (!file) return;

    const maxMegabytes = config.form.logoMaxBytes / (1024 * 1024);
    if (file.size > config.form.logoMaxBytes) {
      clearLogo();
      setFieldError(input, `Ce fichier est trop lourd. Choisissez une image de ${maxMegabytes} Mo maximum.`);
      return;
    }
    const url = URL.createObjectURL(file);
    const readable = file.type.startsWith('image/') && await isReadableImage(url);
    if (input.files[0] !== file) { // Un autre fichier a été choisi entre-temps.
      URL.revokeObjectURL(url);
      return;
    }
    if (!readable) {
      URL.revokeObjectURL(url);
      clearLogo();
      setFieldError(input, "Ce fichier n’est pas une image lisible. Essayez un PNG, un JPG ou un SVG.");
      return;
    }

    if (state.logoUrl) URL.revokeObjectURL(state.logoUrl);
    state.logoUrl = url;
    state.logoName = file.name;
    setFieldError(input, '');
    byId('logo-image').src = url;
    byId('logo-name').textContent = file.name;
    byId('logo-preview').hidden = false;
    renderFormPreview();
  }

  /* ---------- Formulaire : sous-domaine ---------- */

  function toSubdomain(text) {
    return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').slice(0, 63).replace(/^-+|-+$/g, '');
  }

  /* Propose un sous-domaine d’après le nom, tant que le visiteur ne l’a pas saisi lui-même. */
  function initSubdomainSuggestion() {
    const { instanceName, subdomain } = form.elements;
    let suggestion = '';
    instanceName.addEventListener('input', () => {
      if (subdomain.value !== suggestion) return;
      suggestion = toSubdomain(instanceName.value);
      subdomain.value = suggestion;
      if (suggestion && subdomain.getAttribute('aria-invalid')) validateField(subdomain);
    });
    form.addEventListener('reset', () => { suggestion = ''; });
  }

  /* ---------- Formulaire : validation ---------- */

  const todayIso = () => InstancePreview.formatDate(new Date(), 'AAAA-MM-JJ');

  const required = (message) => (value) => (value ? '' : message);

  /* Chaque règle reçoit la valeur nettoyée et le champ, et renvoie un message ou ''. */
  const VALIDATORS = {
    fullName: required('Indiquez votre nom complet.'),
    organization: required('Indiquez le nom de votre organisation.'),
    email(value) {
      if (!value) return 'Indiquez votre e-mail professionnel.';
      return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(value)
        ? '' : 'Vérifiez le format, par exemple nom@organisation.fr.';
    },
    phone(value) {
      if (!value) return '';
      const digits = value.replace(/\D/g, '').length;
      return /^\+?[\d\s().-]+$/.test(value) && digits >= 8 && digits <= 15
        ? '' : 'Saisissez 8 à 15 chiffres, par exemple +33 1 23 45 67 89.';
    },
    instanceName: required("Donnez un nom à l’instance."),
    subdomain(value) {
      if (!value) return 'Indiquez le sous-domaine souhaité.';
      if (value.length > 63) return 'Le sous-domaine est limité à 63 caractères.';
      if (/[^a-z0-9-]/.test(value)) return 'Utilisez uniquement des minuscules sans accent, des chiffres et des tirets.';
      if (/^-|-$/.test(value)) return 'Le sous-domaine ne peut ni commencer ni finir par un tiret.';
      return '';
    },
    startDate(value, field) {
      if (field.validity.badInput) return 'Cette date est incomplète.';
      return value && value < todayIso() ? "Choisissez une date à partir d’aujourd’hui." : '';
    },
    consent: (value, field) => (field.checked ? '' : 'Votre accord est nécessaire pour traiter la demande.'),
  };

  function validateField(field) {
    const message = VALIDATORS[field.name](field.value.trim(), field);
    setFieldError(field, message);
    return !message;
  }

  function validateForm() {
    return Object.keys(VALIDATORS)
      .map((name) => form.elements[name])
      .filter((field) => !field.matches(':disabled'))
      .filter((field) => !validateField(field));
  }

  /* Une silhouette s’éclaire pour chaque champ obligatoire correctement rempli. */
  function renderProgress() {
    const fields = [...form.querySelectorAll('[required]')].filter((field) => !field.matches(':disabled'));
    const done = fields.map((field) => !VALIDATORS[field.name](field.value.trim(), field));
    const count = done.filter(Boolean).length;
    const people = byId('progress-people');
    if (people.children.length !== fields.length) {
      people.replaceChildren(...fields.map(() => createElement('span', { className: 'person' })));
    }
    [...people.children].forEach((person, index) => person.classList.toggle('is-lit', done[index]));
    byId('progress-text').textContent = `${count} champ${count > 1 ? 's' : ''} obligatoire${count > 1 ? 's' : ''} sur ${fields.length}`;
  }

  function clearErrors() {
    form.querySelectorAll('[aria-invalid]').forEach((field) => setFieldError(field, ''));
    form.querySelectorAll('.error').forEach((node) => { node.textContent = ''; });
    byId('form-status').textContent = '';
  }

  function initValidation() {
    form.elements.startDate.min = todayIso();
    Object.keys(VALIDATORS).forEach((name) => {
      const field = form.elements[name];
      field.addEventListener('change', () => validateField(field));
      field.addEventListener('input', () => {
        if (field.hasAttribute('aria-invalid')) validateField(field);
      });
    });
  }

  /* ---------- Formulaire : récapitulatif et état de succès ---------- */

  function formatIsoDate(iso) {
    const [year, month, day] = iso.split('-').map(Number);
    return InstancePreview.formatDate(new Date(year, month - 1, day), textValue('dateFormat'));
  }

  const selectedLabel = (name) => form.elements[name].selectedOptions[0].textContent;

  function describeInstance() {
    const wording = [['Essai', 'trialLabel'], ['Patient', 'patientLabel'], ['Visite', 'visitLabel']]
      .filter(([, name]) => textValue(name))
      .map(([original, name]) => `${original} → ${textValue(name)}`);
    const behaviors = config.form.behaviors.filter(({ id }) => isChecked(id)).map(({ label }) => label);
    return [
      ['Instance', textValue('instanceName')],
      ['Sous-domaine', textValue('subdomain')],
      ['Type de structure', selectedLabel('structureType')],
      ['Langue', selectedLabel('language')],
      ['Mise en service', textValue('startDate') && formatIsoDate(textValue('startDate'))],
      ['Wording', wording.join(', ')],
      ['Comportement', behaviors.join(', ')],
      ['Couleur principale', textValue('color').toUpperCase()],
      ['Logo', state.logoName],
      ['Format de date', textValue('dateFormat')],
    ].filter(([, value]) => value);
  }

  function collectSummary() {
    const plan = recommendPlan(state.trials, state.users);
    const rows = [
      ['Type de demande', config.requestTypes[state.requestType].summaryLabel],
      ['Offre simulée', `${plan.name}, ${volumesText()}`],
      ['Tarif', formatPrice(plan)],
      ['Contact', `${textValue('fullName')}, ${textValue('organization')}`],
      ['E-mail', textValue('email')],
      ['Téléphone', textValue('phone')],
    ];
    if (state.requestType === 'purchase') {
      rows.push(...describeInstance());
    }
    rows.push(['Message', textValue('message')]);
    return rows.filter(([, value]) => value);
  }

  function showSuccess() {
    fillSummary(byId('summary-list'), collectSummary());
    byId('request-layout').hidden = true;
    byId('request-success').hidden = false;
    byId('checkout-steps').hidden = true;
    byId('success-title').focus({ preventScroll: true });
    byId('demande').scrollIntoView();
  }

  function showForm() {
    byId('request-layout').hidden = false;
    byId('request-success').hidden = true;
    PaymentFlow.hide();
    renderCheckout();
  }

  function startPayment() {
    const plan = recommendPlan(state.trials, state.users);
    try {
      PaymentFlow.start({
        customer: Object.fromEntries(['fullName', 'organization', 'email', 'phone', 'message'].map((name) => [name, textValue(name)])),
        subscription: { planId: plan.id, planName: plan.name, trials: state.trials, users: state.users, priceLabel: formatPrice(plan) },
        instance: describeInstance(),
      });
    } catch {
      byId('form-status').textContent = 'La demande n’a pas pu être enregistrée dans ce navigateur. Vérifiez que le stockage local est autorisé.';
    }
  }

  function returnToForm() {
    showForm();
    byId('demande').scrollIntoView();
    byId('request-title').focus({ preventScroll: true });
  }

  function handleSubmit(event) {
    event.preventDefault();
    const invalidFields = validateForm();
    if (invalidFields.length > 0) {
      byId('form-status').textContent = invalidFields.length === 1
        ? 'Un champ est à corriger avant de continuer.'
        : `${invalidFields.length} champs sont à corriger avant de continuer.`;
      invalidFields[0].focus();
      return;
    }
    byId('form-status').textContent = '';
    if (needsPayment()) {
      startPayment();
      return;
    }
    // Démonstration : c’est ici que se branchera l’envoi réel de la demande.
    showSuccess();
  }

  function startNewRequest() {
    form.reset();
    clearErrors();
    clearLogo();
    setRequestType('contact');
    byId('demande').scrollIntoView();
    byId('request-title').focus({ preventScroll: true });
  }

  /* Sur petit écran, l’aperçu suit la section Affichage au lieu de rester sur le côté. */
  function initPreviewPlacement() {
    const compact = window.matchMedia('(max-width: 1023px)');
    const place = () => {
      const preview = byId('preview-panel');
      if (compact.matches) byId('display-section').after(preview);
      else byId('request-aside').append(preview);
    };
    compact.addEventListener('change', place);
    place();
  }

  function initForm() {
    fillSelect('structureType', config.form.structureTypes);
    fillSelect('language', config.form.languages);
    fillSelect('dateFormat', config.form.dateFormats);
    byId('behavior-options').append(...config.form.behaviors.map(createBehaviorOption));
    form.elements.color.defaultValue = config.form.defaultColor;

    form.querySelectorAll('[name="requestType"]').forEach((radio) => {
      radio.addEventListener('change', () => setRequestType(radio.value));
    });
    form.addEventListener('input', () => {
      renderFormPreview();
      renderProgress();
    });
    form.addEventListener('submit', handleSubmit);
    form.elements.logo.addEventListener('change', handleLogoChange);
    byId('logo-remove').addEventListener('click', () => {
      clearLogo();
      form.elements.logo.focus();
    });
    byId('edit-request').addEventListener('click', returnToForm);
    byId('new-request').addEventListener('click', startNewRequest);

    initSubdomainSuggestion();
    initValidation();
    initPreviewPlacement();
    renderFormPreview();
  }

  /* ---------- Démonstration du vocabulaire ---------- */

  const demo = { color: config.demo.colors[0].value };

  function createChoice(name, value, label, checked) {
    const choice = createElement('label', { className: 'choice' });
    const input = createElement('input', { attributes: { type: 'radio', name: `demo-${name}`, value } });
    input.checked = checked;
    input.addEventListener('change', () => {
      demo[name] = value;
      renderDemo();
    });
    choice.append(input, createElement('span', { text: label }));
    return choice;
  }

  function createChoiceGroup(legend, choices) {
    const group = createElement('fieldset', { className: 'choices' });
    group.append(createElement('legend', { text: legend }), ...choices);
    return group;
  }

  function renderDemo() {
    InstancePreview.render(byId('demo-preview'), {
      ...demo, name: 'CHU Exemple', language: 'fr', visitAlerts: true, dateFormat: config.form.dateFormats[0],
    });
  }

  /* Reporte les choix de la démonstration dans le formulaire de demande d’achat. */
  function applyDemoToForm() {
    config.demo.words.forEach(({ field, options }) => {
      form.elements[field].value = demo[field] === options[0] ? '' : demo[field];
    });
    form.elements.color.value = demo.color;
    setRequestType('purchase');
    renderFormPreview();
  }

  function initDemo() {
    const groups = config.demo.words.map(({ field, legend, options }) => {
      [demo[field]] = options;
      return createChoiceGroup(legend, options.map((option, index) => createChoice(field, option, option, index === 0)));
    });
    const swatches = config.demo.colors.map(({ value, label }, index) => {
      const choice = createChoice('color', value, label, index === 0);
      choice.classList.add('choice--color');
      choice.style.setProperty('--swatch', value);
      return choice;
    });
    byId('demo-choices').append(...groups, createChoiceGroup('Votre couleur', swatches));
    byId('demo-apply').addEventListener('click', applyDemoToForm);
    renderDemo();
  }

  /* ---------- Navigation ---------- */

  function initNavigation() {
    const toggle = byId('menu-toggle');
    const nav = byId('main-nav');
    const setOpen = (open) => {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    };
    toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
    nav.addEventListener('click', (event) => { if (event.target.closest('a')) setOpen(false); });
    document.addEventListener('click', (event) => { if (!event.target.closest('.header')) setOpen(false); });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });

    // Les liens vers le formulaire présélectionnent le type de demande.
    document.querySelectorAll('a[data-request-type]').forEach((link) => {
      link.addEventListener('click', () => setRequestType(link.dataset.requestType));
    });
    highlightCurrentSection(nav);
  }

  function highlightCurrentSection(nav) {
    const links = new Map([...nav.querySelectorAll('a')].map((link) => [link.hash.slice(1), link]));
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        const link = links.get(target.id);
        if (isIntersecting) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    links.forEach((link, id) => observer.observe(byId(id)));
  }

  /* ---------- Démarrage ---------- */

  byId('plan-list').append(...plans.map(createPlanCard));
  initNavigation();
  initSimulator();
  initForm();
  initDemo();
  setRequestType(state.requestType);
  renderOffer();
  PaymentFlow.init({ onBack: returnToForm });
})();
