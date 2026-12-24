/*
 * Paiement : moyens acceptés, coordonnées bancaires et justificatif.
 * Ces valeurs sont publiques : n’y mettre aucun identifiant ni accès bancaire.
 * Une valeur `null` s’affiche comme « [… à renseigner] ». Tout est À VALIDER par Innosoft.
 */
const PAYMENT_CONFIG = {
  referencePrefix: 'PAY',

  // Montant proposé à l’administrateur : prix mensuel du plan multiplié par `monthsBilled`.
  billing: { monthsBilled: 1 },

  bankDetails: [
    { label: 'Banque', value: null },
    { label: 'Titulaire du compte', value: null },
    { label: 'IBAN / RIB', value: null },
    { label: 'Numéro de compte', value: null },
    { label: 'SWIFT / BIC', value: null },
  ],

  notice: 'Effectuez votre virement avec les informations ci-dessous. Une fois le virement réalisé, ajoutez votre justificatif pour que notre équipe puisse vérifier votre paiement.',
  referenceHelp: 'Indiquez cette référence dans le motif de votre virement, si votre banque le permet.',

  methods: [
    { id: 'bank-transfer', label: 'Virement bancaire' },
    { id: 'other', label: 'Autre moyen convenu avec notre équipe' },
  ],

  proof: {
    maxBytes: 10 * 1024 * 1024,
    // `signature` : premiers octets attendus, pour écarter un fichier simplement renommé.
    types: [
      { label: 'PDF', mime: 'application/pdf', extensions: ['pdf'], signature: [0x25, 0x50, 0x44, 0x46] },
      { label: 'JPG', mime: 'image/jpeg', extensions: ['jpg', 'jpeg'], signature: [0xff, 0xd8, 0xff] },
      { label: 'PNG', mime: 'image/png', extensions: ['png'], signature: [0x89, 0x50, 0x4e, 0x47] },
    ],
  },
};
