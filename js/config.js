/*
 * Configuration métier d’Innogec Light.
 * Limites, noms, prix et options se modifient ici, sans toucher au HTML ni à main.js.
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
      requestType: 'purchase',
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
      requestType: 'purchase',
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
      requestType: 'contact',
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

  simulator: {
    defaults: { trials: 10, users: 8 },
    min: 1,
    sliderMax: 200,
    // La saisie au clavier accepte des volumes supérieurs au curseur.
    inputMax: 9999,
  },

  requestTypes: {
    contact: {
      submitLabel: 'Être recontacté',
      summaryLabel: 'Contact commercial',
      hint: 'Laissez vos coordonnées, un commercial reprend votre simulation avec vous.',
    },
    purchase: {
      submitLabel: "Envoyer ma demande d’achat",
      // Plans avec un prix : la demande continue vers le paiement. Un plan sur devis n’a pas de montant à régler.
      checkoutLabel: 'Continuer vers le paiement',
      summaryLabel: "Demande d’achat",
      hint: "Décrivez l’instance souhaitée. Un commercial confirme l’offre avant tout lancement.",
    },
  },

  /* Démonstration interactive « Votre vocabulaire ». Le premier terme est celui d’Innogec. */
  demo: {
    words: [
      { field: 'trialLabel', legend: 'Vous dites', options: ['Essai', 'Étude', 'Protocole'] },
      { field: 'patientLabel', legend: 'Vous suivez', options: ['Patient', 'Participant', 'Sujet'] },
      { field: 'visitLabel', legend: 'Vous planifiez', options: ['Visite', 'Consultation', 'Rendez-vous'] },
    ],
    colors: [
      { value: '#5B2358', label: 'Prune' },
      { value: '#B3361E', label: 'Brique' },
      { value: '#1F6B3A', label: 'Vert' },
      { value: '#2B2B33', label: 'Anthracite' },
    ],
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
      { id: 'preBilling', label: 'Activer la préfacturation', fromPlan: 'entreprise' },
    ],
    defaultColor: '#5B2358',
    logoMaxBytes: 2 * 1024 * 1024,
  },
};
