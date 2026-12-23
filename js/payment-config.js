/*
 * Configuration du paiement d’Innogec Light.
 * Ces valeurs sont publiques : n’y mettre aucun identifiant ni accès bancaire.
 * Une valeur `null` s’affiche comme « [… à renseigner] ». Tout est À VALIDER par Innosoft.
 */
const PAYMENT_CONFIG = {
  /*
   * true : le site annonce clairement que rien n’est transmis.
   * Ne passer à false qu’avec un serveur qui reçoit réellement les demandes et les fichiers.
   */
  demoMode: true,

  referencePrefix: 'INN-LIGHT',

  // Le montant à payer est le prix mensuel du plan multiplié par `monthsBilled`.
  billing: { frequencyLabel: 'Mensuelle', monthsBilled: 1 },

  methods: [
    {
      id: 'bank-transfer',
      label: 'Virement bancaire',
      description: 'Depuis votre banque, avec la référence indiquée.',
      details: [
        { label: 'Nom du bénéficiaire', value: null },
        { label: 'Banque', value: null },
        { label: 'IBAN', value: null },
        { label: 'BIC / SWIFT', value: null },
      ],
      notice: 'Après avoir effectué votre virement, veuillez télécharger votre justificatif de paiement afin que notre équipe puisse vérifier et valider votre règlement.',
    },
    {
      id: 'other',
      label: 'Autre moyen de paiement',
      description: 'Selon les modalités convenues avec notre équipe.',
      details: [],
      notice: 'Suivez les instructions reçues de notre équipe, puis téléchargez votre justificatif de paiement.',
    },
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

  /* `customerText` est ce que lit le client sur la page de suivi. */
  statuses: {
    awaiting_payment: {
      label: 'En attente de paiement', tone: 'neutral',
      customerText: 'Effectuez votre paiement, puis ajoutez votre justificatif.',
    },
    proof_submitted: {
      label: 'Justificatif transmis', tone: 'active',
      customerText: 'Votre justificatif attend d’être examiné.',
    },
    under_review: {
      label: 'En cours de vérification', tone: 'active',
      customerText: 'Votre paiement est en cours de vérification.',
    },
    approved: {
      label: 'Paiement validé', tone: 'success',
      customerText: 'La préparation de votre instance peut commencer. L’activation n’est pas automatique.',
    },
    rejected: {
      label: 'Paiement refusé', tone: 'danger',
      customerText: 'Votre paiement n’a pas pu être validé.',
    },
    info_requested: {
      label: 'Informations complémentaires demandées', tone: 'warning',
      customerText: 'Notre équipe a besoin d’une précision pour continuer.',
    },
  },

  rejectionReasons: [
    'Montant incorrect',
    'Justificatif illisible',
    'Justificatif sans rapport avec la commande',
    'Règlement non retrouvé sur le compte',
    'Autre',
  ],

  confirmation: {
    live: 'Votre justificatif de paiement a été transmis pour vérification. Notre équipe procédera à son examen et vous informera de la validation.',
    demo: 'Version de démonstration : votre justificatif n’a pas été transmis à Innosoft. Votre demande et votre fichier sont conservés dans ce navigateur uniquement, pour montrer la suite du parcours.',
  },
};
