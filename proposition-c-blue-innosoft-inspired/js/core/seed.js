/*
 * Données de démonstration. Elles rejouent de vraies actions du parcours : historique,
 * notifications et documents sont donc cohérents. Organisations et personnes fictives.
 */
const Seed = (() => {
  const HOUR = 60 * 60 * 1000;
  const CUSTOMER_ID = 'customer-001';

  const baseForm = {
    structureType: INNOGEC_CONFIG.form.structureTypes[0],
    country: 'France', address: '', phone: '', language: 'fr', startDate: '',
    trialLabel: '', patientLabel: '', visitLabel: '',
    mandatoryCriteria: false, visitAlerts: false, preBilling: false, preBillingNeeds: '',
    color: INNOGEC_CONFIG.form.defaultColor, dateFormat: INNOGEC_CONFIG.form.dateFormats[0], logoName: '', message: '',
  };

  const profile = {
    fullName: 'Client Démo',
    organization: 'Centre de Recherche Clinique Démo',
    email: 'customer@demo-innogec.fr',
    phone: '+216 00 000 000',
    address: '1 rue de la Démonstration, Tunis',
    country: 'Tunisie',
  };

  const sampleFile = (name) => ({ id: Workflow.newId('file'), name, mime: 'application/pdf', size: 184320, isSample: true });
  const samplePayment = { method: 'bank-transfer', date: '', transferReference: '', accountHolder: '', paidAmount: null, comment: '' };

  /* `steps` : [heures avant maintenant, action, détails]. */
  const SCENARIOS = [
    {
      isCustomer: true,
      volumes: { trials: 6, users: 5 },
      form: { ...profile, instanceName: 'CRC Démo Pilote', subdomain: 'crc-demo-pilote', message: 'Première instance, pour un essai pilote.' },
      steps: [
        [1200, 'create'], [1199, 'submit'], [1176, 'requestPayment'],
        [1100, 'submitProof', 'justificatif-virement-pilote.pdf'], [1080, 'confirmProof'], [1056, 'approvePayment'],
        [1052, 'approveRequest'], [1000, 'complete'],
      ],
    },
    {
      isCustomer: true,
      volumes: { trials: 20, users: 15 },
      form: {
        ...profile, instanceName: 'CRC Démo', subdomain: 'crc-demo', trialLabel: 'Étude', patientLabel: 'Participant',
        mandatoryCriteria: true, visitAlerts: true, message: 'Nous aimerions démarrer avec l’équipe de cardiologie.',
      },
      steps: [[75, 'create'], [74, 'submit'], [27, 'requestPayment']],
    },
    {
      volumes: { trials: 4, users: 8 },
      form: { fullName: 'Camille Exemple', organization: 'Clinique des Tilleuls', email: 'camille@tilleuls.example', phone: '+33 1 00 00 00 01', address: '12 avenue des Tilleuls, Lyon', instanceName: 'Clinique des Tilleuls', subdomain: 'clinique-tilleuls' },
      steps: [[6, 'create'], [5, 'submit']],
    },
    {
      volumes: { trials: 32, users: 41 },
      form: { fullName: 'Dominique Modèle', organization: 'Biotech Aurore', structureType: INNOGEC_CONFIG.form.structureTypes[1], email: 'dominique@aurore.example', phone: '+33 1 00 00 00 02', address: '8 quai de l’Exemple, Nantes', instanceName: 'Aurore Études', subdomain: 'aurore-etudes', visitAlerts: true },
      steps: [[170, 'create'], [169, 'submit'], [140, 'requestPayment'], [30, 'submitProof', 'preuve-virement-aurore.pdf']],
    },
    {
      volumes: { trials: 18, users: 22 },
      form: { fullName: 'Alex Specimen', organization: 'Institut Méridien', email: 'alex@meridien.example', address: '3 place du Test, Montpellier', instanceName: 'Méridien', subdomain: 'meridien' },
      steps: [[220, 'create'], [219, 'submit'], [190, 'requestPayment'], [52, 'submitProof', 'virement-meridien.pdf'], [48, 'confirmProof']],
      internalComment: 'Référence du virement à rapprocher avec la comptabilité.',
    },
    {
      volumes: { trials: 80, users: 120 },
      form: { fullName: 'Sacha Témoin', organization: 'Réseau CRO Boréal', structureType: INNOGEC_CONFIG.form.structureTypes[1], email: 'sacha@boreal.example', country: 'Belgique', address: '25 rue du Modèle, Liège', instanceName: 'Boréal', subdomain: 'boreal', preBilling: true, preBillingNeeds: 'À étudier avec votre équipe.' },
      steps: [[130, 'create'], [129, 'submit'], [100, 'requestInfo', 'Pouvez-vous préciser les outils à interfacer (DPI, e-CRF) ?']],
    },
    {
      volumes: { trials: 9, users: 10 },
      form: { fullName: 'Charlie Type', organization: 'Centre Hélios', email: 'charlie@helios.example', address: '40 boulevard Fictif, Nice', instanceName: 'Hélios', subdomain: 'helios' },
      steps: [[400, 'create'], [399, 'submit'], [380, 'requestPayment'], [300, 'submitProof', 'virement-helios.pdf'], [290, 'confirmProof'], [270, 'approvePayment'], [260, 'approveRequest']],
    },
    {
      volumes: { trials: 3, users: 2 },
      form: { fullName: 'Lou Prototype', organization: 'Association Delta', email: 'lou@delta.example', address: '7 impasse Imaginaire, Lille', instanceName: 'Delta', subdomain: 'delta' },
      steps: [[600, 'create'], [599, 'submit'], [560, 'rejectRequest', 'Votre projet ne porte pas sur la gestion d’essais cliniques.']],
    },
  ];

  function detailsFor(action, value) {
    if (action === 'submitProof') return { payment: samplePayment, file: sampleFile(value) };
    return value ? { message: value } : {};
  }

  function build() {
    const now = Date.now();
    const state = { version: 1, sequence: 0, profiles: { [CUSTOMER_ID]: { ...profile } }, requests: [], notifications: [] };
    SCENARIOS.forEach(({ isCustomer, volumes, form, steps, internalComment }) => {
      let request;
      steps.forEach(([hoursAgo, action, value]) => {
        const at = new Date(now - hoursAgo * HOUR).toISOString();
        if (action === 'create') {
          request = Workflow.create(state, { volumes, form: { ...baseForm, ...form } }, { customerId: isCustomer ? CUSTOMER_ID : null, at });
        } else {
          Workflow.perform(state, request.reference, action, { at, ...detailsFor(action, value) });
        }
      });
      if (internalComment) Workflow.addInternalComment(state, request.reference, { text: internalComment });
    });
    // Les notifications d’une demande terminée sont déjà lues.
    state.notifications.forEach((notification) => {
      notification.read = Workflow.find(state, notification.reference).status === 'completed';
    });
    return state;
  }

  return { build };
})();
