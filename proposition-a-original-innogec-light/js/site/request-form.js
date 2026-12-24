/* Demande d’abonnement : configuration, récapitulatif, puis envoi ou brouillon. */
const RequestForm = (() => {
  const { byId, createElement, fillSummary, setFieldError, fillSelect } = Dom;
  const { form: options, demo } = INNOGEC_CONFIG;
  const form = byId('request-form');
  const PANELS = ['request-layout', 'request-review', 'request-done'];
  const CHECKBOXES = [...options.behaviors, options.preBilling];
  const TEXT_FIELDS = [
    'organization', 'structureType', 'country', 'address', 'fullName', 'email', 'phone', 'instanceName', 'subdomain',
    'language', 'startDate', 'trialLabel', 'patientLabel', 'visitLabel', 'preBillingNeeds', 'color', 'dateFormat', 'message',
  ];

  let logo = { url: null, name: '' };
  let draftReference = null;

  const textValue = (name) => form.elements[name].value.trim();
  const isChecked = (name) => form.elements[name].checked;

  /* ---------- Règles de saisie ---------- */

  const RULES = {
    organization: Validation.required('Indiquez le nom de votre organisation.'),
    country: Validation.required('Indiquez votre pays.'),
    fullName: Validation.required('Indiquez votre nom complet.'),
    email: Validation.email,
    phone: Validation.phone,
    instanceName: Validation.required('Donnez un nom à l’instance.'),
    subdomain(value) {
      if (!value) return 'Indiquez le sous-domaine souhaité.';
      if (value.length > 63) return 'Le sous-domaine est limité à 63 caractères.';
      if (/[^a-z0-9-]/.test(value)) return 'Utilisez uniquement des minuscules sans accent, des chiffres et des tirets.';
      if (/^-|-$/.test(value)) return 'Le sous-domaine ne peut ni commencer ni finir par un tiret.';
      return '';
    },
    startDate(value, field) {
      if (field.validity.badInput) return 'Cette date est incomplète.';
      return value && value < Format.today() ? 'Choisissez une date à partir d’aujourd’hui.' : '';
    },
    consent: (value, field) => (field.checked ? '' : 'Votre accord est nécessaire pour traiter la demande.'),
  };
  const validator = Validation.bind(form, RULES);

  /* ---------- Options ---------- */

  function createOption(option) {
    return createElement('label', { className: 'check' },
      createElement('input', { attributes: { type: 'checkbox', name: option.id, id: option.id, 'aria-describedby': `${option.id}-note` } }),
      createElement('span', {},
        createElement('span', { text: option.label }),
        createElement('small', { attributes: { id: `${option.id}-note` } })));
  }

  const renderOptionNotes = (volumes, plan) => CHECKBOXES.forEach((option) => {
    byId(`${option.id}-note`).textContent = Pricing.optionNote(option, plan);
  });

  /* ---------- Aperçu de l’instance et logo ---------- */

  function renderPreview() {
    byId('color-value').textContent = textValue('color').toUpperCase();
    byId('pre-billing-needs').hidden = !isChecked('preBilling');
    InstancePreview.render(byId('form-preview'), {
      name: textValue('instanceName'),
      logoUrl: logo.url,
      ...Object.fromEntries(['language', 'trialLabel', 'patientLabel', 'visitLabel', 'color', 'dateFormat'].map((name) => [name, textValue(name)])),
      ...Object.fromEntries(CHECKBOXES.map(({ id }) => [id, isChecked(id)])),
    });
  }

  function clearLogo() {
    if (logo.url) URL.revokeObjectURL(logo.url);
    logo = { url: null, name: '' };
    form.elements.logo.value = '';
    byId('logo-preview').hidden = true;
    byId('logo-image').removeAttribute('src');
    renderPreview();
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
    if (file.size > options.logoMaxBytes) {
      clearLogo();
      setFieldError(input, `Ce fichier est trop lourd. Choisissez une image de ${Format.size(options.logoMaxBytes)} maximum.`);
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
      setFieldError(input, 'Ce fichier n’est pas une image lisible. Essayez un PNG, un JPG ou un SVG.');
      return;
    }
    if (logo.url) URL.revokeObjectURL(logo.url);
    logo = { url, name: file.name };
    setFieldError(input, '');
    byId('logo-image').src = url;
    byId('logo-name').textContent = file.name;
    byId('logo-preview').hidden = false;
    renderPreview();
  }

  /* ---------- Sous-domaine proposé ---------- */

  const toSubdomain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').slice(0, 63).replace(/^-+|-+$/g, '');

  /* Suit le nom de l’instance, tant que le visiteur n’a pas saisi le sous-domaine lui-même. */
  function initSubdomainSuggestion() {
    const { instanceName, subdomain } = form.elements;
    let suggestion = '';
    instanceName.addEventListener('input', () => {
      if (subdomain.value !== suggestion) return;
      suggestion = toSubdomain(instanceName.value);
      subdomain.value = suggestion;
      if (suggestion && subdomain.hasAttribute('aria-invalid')) validator.validateField('subdomain');
    });
    form.addEventListener('reset', () => { suggestion = ''; });
  }

  /* ---------- Avancement ---------- */

  function renderProgress() {
    const fields = [...form.querySelectorAll('[required]')];
    const done = fields.map(({ name }) => validator.isValid(name));
    const count = done.filter(Boolean).length;
    const marks = byId('progress-people');
    if (marks.children.length !== fields.length) {
      marks.replaceChildren(...fields.map(() => createElement('span', { className: 'person' })));
    }
    [...marks.children].forEach((mark, index) => mark.classList.toggle('is-lit', done[index]));
    byId('progress-text').textContent = `${Format.plural(count, 'champ')} obligatoire${count > 1 ? 's' : ''} sur ${fields.length}`;
  }

  function refresh() {
    renderPreview();
    renderProgress();
  }

  /* ---------- Lecture et écriture des valeurs ---------- */

  const readValues = () => ({
    ...Object.fromEntries(TEXT_FIELDS.map((name) => [name, textValue(name)])),
    ...Object.fromEntries(CHECKBOXES.map(({ id }) => [id, isChecked(id)])),
    logoName: logo.name,
  });

  function fill(values) {
    TEXT_FIELDS.filter((name) => values[name]).forEach((name) => { form.elements[name].value = values[name]; });
    CHECKBOXES.filter(({ id }) => id in values).forEach(({ id }) => { form.elements[id].checked = values[id]; });
    refresh();
  }

  const currentOrder = () => ({ volumes: Offer.volumes(), form: readValues() });

  /* ---------- Étapes ---------- */

  function showPanel(id, { focus = true } = {}) {
    PANELS.forEach((panel) => { byId(panel).hidden = panel !== id; });
    const step = PANELS.indexOf(id);
    [...byId('checkout-steps').children].forEach((item, index) => {
      item.classList.toggle('is-done', index < step);
      item.classList.toggle('is-current', index === step);
      if (index === step) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
    if (!focus) return;
    byId('demande').scrollIntoView();
    byId(`${id}-title`).focus({ preventScroll: true });
  }

  function showReview() {
    const cards = Object.values(Describe.sections(currentOrder())).filter(({ rows }) => rows.some(([, value]) => value));
    byId('review-sections').replaceChildren(...cards.map(({ title, rows }) => {
      const list = createElement('dl', { className: 'summary' });
      fillSummary(list, rows);
      return createElement('section', { className: 'panel' }, createElement('h3', { text: title }), list);
    }));
    byId('review-status').textContent = '';
    showPanel('request-review');
  }

  function save(submit) {
    let request;
    try {
      request = Requests.saveOrder(currentOrder(), { draftReference, submit });
    } catch {
      byId('review-status').textContent = 'La demande n’a pas pu être enregistrée. Vérifiez que votre navigateur autorise le stockage local.';
      return;
    }
    draftReference = null;
    showDone(request, submit);
  }

  function showDone(request, isSubmitted) {
    byId('request-done-title').textContent = isSubmitted ? 'Votre demande est enregistrée' : 'Votre brouillon est enregistré';
    byId('done-reference').textContent = request.reference;
    byId('done-next').textContent = isSubmitted
      ? 'Connectez-vous à votre espace client pour suivre votre demande. Notre équipe l’examine, puis vous y donne les instructions de paiement.'
      : 'Retrouvez-le dans votre espace client pour le compléter et l’envoyer.';
    const page = `request-details.html?ref=${request.reference}`;
    const isConnected = Auth.current()?.role === 'customer';
    byId('done-link').href = isConnected ? `console/${page}` : `console/login.html?next=${encodeURIComponent('dashboard.html')}`;
    form.reset();
    Offer.setVolumes({}); // Les volumes simulés restent affichés après la remise à zéro.
    byId('request-draft').hidden = true;
    clearLogo();
    validator.clear();
    prefill();
    showPanel('request-done');
  }

  /* ---------- Ouverture ---------- */

  /* Un client connecté retrouve ses coordonnées et peut reprendre un brouillon. */
  function prefill() {
    const account = Auth.current();
    if (account?.role === 'customer') fill(Requests.profile(account));
    else refresh();
  }

  function openDraft() {
    const reference = new URLSearchParams(window.location.search).get('brouillon');
    const account = Auth.current();
    const draft = reference && account && Requests.find(account, reference);
    if (draft?.status !== 'draft') return;
    draftReference = reference;
    Offer.setVolumes({ trials: draft.trialsCount, users: draft.usersCount });
    fill(draft.form);
    byId('request-draft').hidden = false;
    byId('request-draft').textContent = `Vous modifiez le brouillon ${reference}. Votre accord et votre logo sont à redonner.`;
    showPanel('request-layout');
  }

  /* Reporte les choix de la démonstration de vocabulaire. */
  function applyWording(choices) {
    demo.words.forEach(({ field, options: words }) => {
      form.elements[field].value = choices[field] === words[0] ? '' : choices[field];
    });
    form.elements.color.value = choices.color;
    refresh();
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

  function init() {
    fillSelect(form.elements.structureType, options.structureTypes);
    fillSelect(form.elements.language, options.languages);
    fillSelect(form.elements.dateFormat, options.dateFormats);
    byId('behavior-options').append(...options.behaviors.map(createOption));
    byId('pre-billing-option').append(createOption(options.preBilling));
    form.elements.color.defaultValue = options.defaultColor;
    form.elements.startDate.min = Format.today();

    form.addEventListener('input', refresh);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (validator.validateAll(byId('form-status'))) showReview();
    });
    form.elements.logo.addEventListener('change', handleLogoChange);
    byId('logo-remove').addEventListener('click', () => {
      clearLogo();
      form.elements.logo.focus();
    });
    byId('review-edit').addEventListener('click', () => showPanel('request-layout'));
    byId('review-confirm').addEventListener('click', () => save(true));
    byId('review-draft').addEventListener('click', () => save(false));
    byId('done-new').addEventListener('click', () => showPanel('request-layout'));

    initSubdomainSuggestion();
    initPreviewPlacement();
    Offer.onChange(renderOptionNotes);
    prefill();
    showPanel('request-layout', { focus: false });
    openDraft();
  }

  init();
  return { applyWording };
})();
