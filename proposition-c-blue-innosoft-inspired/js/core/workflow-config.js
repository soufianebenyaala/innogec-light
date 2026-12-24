/*
 * Parcours d’une demande : statuts, actions possibles et textes associés.
 * Aucune décision n’est automatique : chaque changement vient d’une action du client ou de l’administrateur.
 */
const WORKFLOW_CONFIG = {
  referencePrefix: 'IL',

  statuses: {
    draft: {
      label: 'Brouillon', tone: 'neutral', icon: 'edit',
      text: 'Cette demande n’est pas encore envoyée. Vous pouvez la compléter à tout moment.',
      next: 'Vérifiez votre configuration, puis envoyez votre demande.',
    },
    submitted: {
      label: 'Demande envoyée', tone: 'active', icon: 'send',
      text: 'Notre équipe examine votre demande. Vous n’avez rien à faire pour le moment.',
      next: 'Nous étudions votre demande et vous indiquons ensuite comment régler votre abonnement.',
    },
    awaiting_payment: {
      label: 'En attente de paiement', tone: 'warning', icon: 'card',
      text: 'Votre demande est prête pour le paiement. Effectuez le virement, puis ajoutez votre justificatif.',
      next: 'Consultez les instructions de paiement, puis envoyez votre justificatif.',
    },
    proof_submitted: {
      label: 'Justificatif envoyé', tone: 'active', icon: 'file',
      text: 'Votre justificatif est enregistré. Il n’a pas encore été vérifié.',
      next: 'Notre équipe confirme la réception de votre justificatif, puis vérifie le paiement.',
    },
    payment_under_verification: {
      label: 'Paiement en vérification', tone: 'active', icon: 'search',
      text: 'Notre équipe contrôle votre paiement. Vous n’avez rien à faire pour le moment.',
      next: 'Nous vous informons ici dès que la vérification est terminée.',
    },
    info_requested: {
      label: 'Informations demandées', tone: 'warning', icon: 'message',
      text: 'Notre équipe a besoin d’une précision pour continuer.',
      next: 'Lisez le message de notre équipe et répondez, avec un document si besoin.',
    },
    payment_approved: {
      label: 'Paiement validé', tone: 'success', icon: 'check',
      text: 'Votre paiement est validé. Votre demande attend son approbation finale.',
      next: 'Notre équipe termine l’examen de votre demande.',
    },
    approved: {
      label: 'Demande approuvée', tone: 'success', icon: 'shield',
      text: 'Votre demande est approuvée. L’activation de l’instance n’est pas automatique.',
      next: 'Notre équipe vous contacte pour préparer votre instance.',
    },
    rejected: {
      label: 'Demande refusée', tone: 'danger', icon: 'close',
      text: 'Votre demande n’a pas été retenue. Lisez le motif ci-dessous.',
      next: 'Vous pouvez nous contacter ou faire une nouvelle demande.',
    },
    completed: {
      label: 'Terminée', tone: 'success', icon: 'flag',
      text: 'Votre demande est clôturée.',
      next: 'Vous n’avez plus rien à faire pour cette demande.',
    },
  },

  /* Remplace le texte du statut « En attente de paiement » après un refus. */
  paymentRejected: {
    text: 'Votre dernier justificatif a été refusé. Lisez le motif, puis envoyez un nouveau justificatif.',
    next: 'Corrigez le point signalé, puis envoyez un nouveau justificatif.',
  },

  paymentStatuses: {
    not_requested: { label: 'Pas encore demandé', tone: 'neutral', icon: 'clock' },
    awaiting_payment: { label: 'En attente de paiement', tone: 'warning', icon: 'card' },
    proof_submitted: { label: 'Justificatif envoyé', tone: 'active', icon: 'file' },
    under_verification: { label: 'En cours de vérification', tone: 'active', icon: 'search' },
    approved: { label: 'Validé', tone: 'success', icon: 'check' },
    rejected: { label: 'Refusé', tone: 'danger', icon: 'close' },
    info_requested: { label: 'Informations demandées', tone: 'warning', icon: 'message' },
  },

  documentStatuses: {
    available: { label: 'Disponible', tone: 'neutral', icon: 'file' },
    received: { label: 'Envoyé', tone: 'active', icon: 'send' },
    under_verification: { label: 'En vérification', tone: 'active', icon: 'search' },
    accepted: { label: 'Accepté', tone: 'success', icon: 'check' },
    rejected: { label: 'Refusé', tone: 'danger', icon: 'close' },
  },

  documentTypes: {
    payment_proof: 'Justificatif de paiement',
    additional: 'Document complémentaire',
    summary: 'Récapitulatif de la demande',
    instructions: 'Document administratif',
  },

  /* Grandes étapes affichées dans la barre de progression. */
  milestones: [
    { label: 'Envoyée', reachedAt: ['submitted'] },
    { label: 'Paiement', reachedAt: ['awaiting_payment'] },
    { label: 'Justificatif', reachedAt: ['proof_submitted'] },
    { label: 'Vérification', reachedAt: ['payment_under_verification'] },
    { label: 'Paiement validé', reachedAt: ['payment_approved'] },
    { label: 'Approuvée', reachedAt: ['approved'] },
    { label: 'Terminée', reachedAt: ['completed'] },
  ],

  /*
   * `from` : statuts de départ autorisés. `to` et `payment` : statuts obtenus.
   * `event` : ligne de l’historique. `notify` : notification envoyée au client.
   */
  actions: {
    submit: {
      by: 'customer', from: ['draft'], to: 'submitted', event: 'Demande envoyée',
      notify: { title: 'Votre demande est envoyée', text: 'Notre équipe va l’examiner.' },
    },
    submitProof: {
      by: 'customer', from: ['awaiting_payment'], to: 'proof_submitted', payment: 'proof_submitted',
      event: 'Justificatif de paiement envoyé',
      notify: { title: 'Votre justificatif est enregistré', text: 'Il attend d’être examiné par notre équipe.' },
    },
    answerInfo: {
      by: 'customer', from: ['info_requested'], resume: true, event: 'Informations complémentaires envoyées',
    },
    requestPayment: {
      by: 'admin', from: ['submitted'], to: 'awaiting_payment', payment: 'awaiting_payment',
      label: 'Demander le paiement', icon: 'card', primary: true, event: 'Paiement demandé',
      intro: 'Le client reçoit les instructions de paiement dans son espace.',
      message: { label: 'Instructions complémentaires pour le client', required: false },
      notify: { title: 'Votre demande est en attente de paiement', text: 'Les instructions de paiement sont disponibles.' },
    },
    confirmProof: {
      by: 'admin', from: ['proof_submitted'], to: 'payment_under_verification', payment: 'under_verification',
      label: 'Confirmer la réception du justificatif', icon: 'search', primary: true,
      event: 'Justificatif reçu, vérification en cours',
      intro: 'Le paiement passe en vérification. Il n’est pas encore validé.',
      message: { label: 'Message pour le client', required: false },
      notify: { title: 'Votre paiement est en vérification', text: 'Notre équipe a bien reçu votre justificatif.' },
    },
    approvePayment: {
      by: 'admin', from: ['payment_under_verification'], to: 'payment_approved', payment: 'approved',
      label: 'Valider le paiement', icon: 'check', primary: true, event: 'Paiement validé',
      intro: 'Contrôlez d’abord le règlement sur le compte bancaire. Cette démonstration n’effectue aucun contrôle bancaire.',
      message: { label: 'Message pour le client', required: false },
      notify: { title: 'Votre paiement est validé', text: 'Votre demande attend maintenant son approbation finale.' },
    },
    rejectPayment: {
      by: 'admin', from: ['payment_under_verification'], to: 'awaiting_payment', payment: 'rejected',
      label: 'Refuser le paiement', icon: 'close', danger: true, event: 'Paiement refusé',
      intro: 'Le client voit le motif et peut envoyer un nouveau justificatif.',
      reasons: [
        'Montant incorrect',
        'Justificatif illisible',
        'Justificatif sans rapport avec la commande',
        'Règlement non retrouvé sur le compte',
        'Autre',
      ],
      message: { label: 'Explication pour le client', required: true },
      notify: { title: 'Votre paiement est refusé', text: 'Consultez le motif et envoyez un nouveau justificatif.' },
    },
    reopenPayment: {
      by: 'admin', from: ['payment_approved'], to: 'payment_under_verification', payment: 'under_verification',
      label: 'Rouvrir la vérification du paiement', icon: 'refresh', event: 'Vérification du paiement rouverte',
      intro: 'Le paiement n’est plus validé et repasse en vérification.',
      message: { label: 'Message pour le client', required: false },
      notify: { title: 'Votre paiement est de nouveau en vérification', text: 'Notre équipe effectue un contrôle supplémentaire.' },
    },
    approveRequest: {
      by: 'admin', from: ['payment_approved'], to: 'approved',
      label: 'Approuver la demande', icon: 'shield', primary: true, event: 'Demande approuvée',
      intro: 'Aucune instance n’est créée automatiquement.',
      message: { label: 'Message pour le client', required: false },
      notify: { title: 'Votre demande est approuvée', text: 'Notre équipe vous contacte pour la suite.' },
    },
    complete: {
      by: 'admin', from: ['approved'], to: 'completed',
      label: 'Marquer comme terminée', icon: 'flag', primary: true, event: 'Demande terminée',
      intro: 'C’est la dernière étape : la demande ne pourra plus changer de statut.',
      message: { label: 'Message pour le client', required: false },
      notify: { title: 'Votre demande est terminée', text: 'Vous pouvez consulter tout son historique.' },
    },
    requestInfo: {
      by: 'admin', from: ['submitted', 'awaiting_payment', 'proof_submitted', 'payment_under_verification', 'payment_approved'],
      to: 'info_requested',
      label: 'Demander des informations', icon: 'message', event: 'Informations complémentaires demandées',
      intro: 'Le client peut répondre par un commentaire et un document. La demande reprend ensuite là où elle en était.',
      message: { label: 'Message pour le client', required: true },
      notify: { title: 'Des informations sont nécessaires', text: 'Notre équipe attend votre réponse pour continuer.' },
    },
    rejectRequest: {
      by: 'admin', from: ['submitted', 'info_requested', 'awaiting_payment', 'proof_submitted', 'payment_under_verification', 'payment_approved'],
      to: 'rejected',
      label: 'Refuser la demande', icon: 'close', danger: true, event: 'Demande refusée',
      intro: 'Cette décision est définitive et le client en voit le motif.',
      message: { label: 'Motif du refus', required: true },
      notify: { title: 'Votre demande est refusée', text: 'Consultez le motif dans le détail de votre demande.' },
    },
  },

  /* Comptes de démonstration, volontairement publics. Aucun vrai compte ici. */
  accounts: [
    { id: 'customer-001', role: 'customer', name: 'Client Démo', email: 'customer@demo-innogec.fr', password: 'Demo123!' },
    { id: 'admin-001', role: 'admin', name: 'Admin Démo', email: 'admin@demo-innogec.fr', password: 'Admin123!' },
  ],

  // Un fichier déposé reste consultable au plus 24 h dans ce navigateur.
  fileLifetimeMs: 24 * 60 * 60 * 1000,
};
