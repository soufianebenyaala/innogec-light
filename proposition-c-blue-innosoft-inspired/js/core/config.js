/*
 * Configuration métier d’Innogec Light.
 * Limites, noms, prix et options se modifient ici, sans toucher au HTML ni aux autres scripts.
 * Les points marqués « À VALIDER » attendent une décision d’Innosoft (voir README.md).
 */
const INNOGEC_CONFIG = {
  /*
   * Les plans vont du plus petit au plus grand. Le premier plan dont toutes les
   * limites sont respectées est recommandé ; `null` signifie « sans limite ».
   */
  plans: [
    {
      id: 'essentiel',
      name: 'Essentiel',
      limits: { trials: 10, users: 10 },
      // À VALIDER : remplacer null par un nombre, par exemple 100.
      monthlyPrice: null,
      features: [
        'Suivi des essais, inclusions et visites',
        'Wording personnalisable',
        'Support par e-mail',
      ],
      cta: 'Choisir Essentiel',
      // Valeurs reportées dans le simulateur quand le visiteur choisit ce plan.
      preset: { trials: 10, users: 10 },
    },
    {
      id: 'pro',
      name: 'Pro',
      highlighted: true,
      limits: { trials: 50, users: 50 },
      // À VALIDER
      monthlyPrice: null,
      features: [
        'Tout Essentiel',
        'Comportement et affichage des champs',
        'Statistiques et exports',
        'Support prioritaire',
      ],
      cta: 'Choisir Pro',
      preset: { trials: 50, users: 50 },
    },
    {
      id: 'entreprise',
      name: 'Entreprise',
      limits: { trials: null, users: null },
      onQuote: true,
      features: [
        'Tout Pro',
        'Préfacturation',
        'Interfaçage DPI / e-CRF',
        'Accompagnement dédié',
      ],
      cta: 'Nous contacter',
      ctaTarget: 'contact',
      preset: { trials: 100, users: 100 },
    },
  ],

  pricing: {
    currency: 'EUR', // À VALIDER
    placeholder: '[PRIX]',
    placeholderNote: 'Tarif à définir',
    period: '/ mois',
    onQuote: 'Sur devis',
  },

  /* Fonctions de l’offre, présentées sur le site. `fromPlan` : premier plan qui les inclut. */
  features: [
    { icon: 'clipboard', title: 'Suivi des essais', text: 'Retrouvez vos essais, vos inclusions et vos visites au même endroit.', fromPlan: 'essentiel' },
    { icon: 'type', title: 'Wording personnalisable', text: 'Remplacez « Essai », « Patient » ou « Visite » par vos propres termes.', fromPlan: 'essentiel' },
    { icon: 'sliders', title: 'Champs configurables', text: 'Adaptez le comportement et l’affichage de certains champs.', fromPlan: 'pro' },
    { icon: 'chart', title: 'Statistiques et exports', text: 'Consultez vos chiffres et exportez vos données.', fromPlan: 'pro' },
    { icon: 'receipt', title: 'Préfacturation', text: 'Une fonction réservée au plan Entreprise, à cadrer avec un commercial.', fromPlan: 'entreprise' },
    { icon: 'link', title: 'Interfaçage DPI / e-CRF', text: 'Reliez Innogec Light à vos outils, avec un accompagnement dédié.', fromPlan: 'entreprise' },
  ],

  contactTopics: ['Choisir un plan', 'Plan Entreprise et devis', 'Fonctionnalités', 'Autre question'],

  simulator: {
    defaults: { trials: 10, users: 8 },
    min: 1,
    sliderMax: 200,
    // La saisie au clavier accepte des volumes supérieurs au curseur.
    inputMax: 9999,
  },

  /* Démonstration interactive « Votre vocabulaire ». Le premier terme est celui d’Innogec. */
  demo: {
    words: [
      { field: 'trialLabel', legend: 'Vous dites', options: ['Essai', 'Étude', 'Protocole'] },
      { field: 'patientLabel', legend: 'Vous suivez', options: ['Patient', 'Participant', 'Sujet'] },
      { field: 'visitLabel', legend: 'Vous planifiez', options: ['Visite', 'Consultation', 'Rendez-vous'] },
    ],
    colors: PROPOSITION.instanceColors,
  },

  form: {
    structureTypes: ['Centre investigateur', 'Promoteur / CRO / Biotech'],
    languages: [
      { value: 'fr', label: 'Français' },
      { value: 'en', label: 'Anglais' },
    ],
    dateFormats: ['JJ/MM/AAAA', 'AAAA-MM-JJ'],
    /*
     * `fromPlan` : premier plan qui inclut l’option d’après la grille des plans.
     * Le prototype n’interdit pas ces choix : on informe, on ne bloque pas. À VALIDER.
     */
    behaviors: [
      { id: 'mandatoryCriteria', label: "Critères d’inclusion obligatoires", fromPlan: 'pro' },
      { id: 'visitAlerts', label: 'Alertes de visites', fromPlan: 'pro' },
    ],
    /* Le prototype ne montre que cette option. Modalités et tarif À VALIDER : rien n’est promis au client. */
    preBilling: { id: 'preBilling', label: 'Activer la préfacturation', fromPlan: 'entreprise' },
    defaultColor: PROPOSITION.instanceColors[0].value,
    logoMaxBytes: 2 * 1024 * 1024,
  },
};
