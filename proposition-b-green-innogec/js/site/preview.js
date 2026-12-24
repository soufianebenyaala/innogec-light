/*
 * Aperçu illustratif d’une instance, utilisé dans la démonstration et dans le formulaire.
 * Les données affichées sont fictives.
 */
const InstancePreview = (() => {
  const TEXTS = {
    fr: {
      trial: 'Essai', patient: 'Patient', visit: 'Visite',
      included: 'inclus', criteria: "Critères d’inclusion", preBilling: 'Préfacturation',
      alert: 'dans 3 jours', defaultName: 'Votre instance',
    },
    en: {
      trial: 'Trial', patient: 'Patient', visit: 'Visit',
      included: 'enrolled', criteria: 'Inclusion criteria', preBilling: 'Pre-billing',
      alert: 'in 3 days', defaultName: 'Your instance',
    },
  };

  const SAMPLE_TRIALS = [
    { code: 'CARDIO-01', included: 18, target: 24, visitInDays: 3 },
    { code: 'ONCO-07', included: 9, target: 30, visitInDays: 8 },
    { code: 'NEURO-12', included: 14, target: 16, visitInDays: 15 },
  ];

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function formatDate(date, format) {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    return format === 'AAAA-MM-JJ' ? `${year}-${month}-${day}` : `${day}/${month}/${year}`;
  }

  function inDays(days) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date;
  }

  /* Texte blanc ou foncé, selon ce qui contraste le mieux avec la couleur choisie. */
  function readableTextColor(hex) {
    const [r, g, b] = [1, 3, 5].map((start) => {
      const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return 1.05 / (luminance + 0.05) >= (luminance + 0.05) / 0.0605 ? '#FFFFFF' : '#1F1F29';
  }

  function buildBar(settings, texts) {
    const bar = el('div', 'instance__bar');
    if (settings.logoUrl) {
      const logo = el('img', 'instance__logo');
      logo.src = settings.logoUrl;
      logo.alt = '';
      bar.append(logo);
    }
    bar.append(el('span', 'instance__name', settings.name || texts.defaultName));
    return bar;
  }

  /* Libellés du rendu précédent, pour n’animer que les mots qui changent. */
  const previousLabels = new WeakMap();

  function buildTabs(settings, labels, texts, previous) {
    const tabs = el('div', 'instance__tabs');
    ['trial', 'patient', 'visit'].forEach((key) => {
      const tab = el('span', '', labels[key]);
      tab.classList.toggle('is-current', key === 'trial');
      tab.classList.toggle('is-new', Boolean(previous) && previous[key] !== labels[key]);
      tabs.append(tab);
    });
    if (settings.preBilling) tabs.append(el('span', '', texts.preBilling));
    return tabs;
  }

  function buildTrial(trial, settings, labels, texts) {
    const row = el('div', 'instance__row');

    const title = el('div', 'instance__trial');
    title.append(el('strong', '', trial.code), el('span', '', `${labels.patient} : ${trial.included}/${trial.target} ${texts.included}`));

    const progress = el('div', 'instance__progress');
    const fill = el('span');
    fill.style.width = `${Math.round((trial.included / trial.target) * 100)}%`;
    progress.append(fill);

    const visit = el('div', 'instance__visit');
    visit.append(el('span', '', labels.visit), el('strong', '', formatDate(inDays(trial.visitInDays), settings.dateFormat)));

    row.append(title, progress, visit);
    return row;
  }

  function render(container, settings) {
    const texts = TEXTS[settings.language] || TEXTS.fr;
    const labels = {
      trial: settings.trialLabel || texts.trial,
      patient: settings.patientLabel || texts.patient,
      visit: settings.visitLabel || texts.visit,
    };

    const body = el('div', 'instance__body');
    if (settings.visitAlerts) {
      body.append(el('p', 'instance__alert', `${labels.visit} CARDIO-01 ${texts.alert}`));
    }
    SAMPLE_TRIALS.forEach((trial) => body.append(buildTrial(trial, settings, labels, texts)));
    if (settings.mandatoryCriteria) {
      body.append(el('p', 'instance__criteria', `${texts.criteria} *`));
    }

    container.style.setProperty('--instance-color', settings.color);
    container.style.setProperty('--instance-on-color', readableTextColor(settings.color));
    container.replaceChildren(buildBar(settings, texts), buildTabs(settings, labels, texts, previousLabels.get(container)), body);
    previousLabels.set(container, labels);
  }

  return { render, formatDate };
})();
