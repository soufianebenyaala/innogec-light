/* Transforme une demande en rubriques lisibles : récapitulatif du site, console et document téléchargé. */
const Describe = (() => {
  const { form: options } = INNOGEC_CONFIG;

  function wordingOf(form) {
    return [['Essai', form.trialLabel], ['Patient', form.patientLabel], ['Visite', form.visitLabel]]
      .filter(([, value]) => value)
      .map(([original, value]) => `${original} → ${value}`)
      .join(', ');
  }

  /* Accepte une commande du site ({ volumes, form }) ou une demande enregistrée. */
  function sections(source) {
    const { form } = source;
    const volumes = source.volumes || { trials: source.trialsCount, users: source.usersCount };
    const plan = Pricing.recommend(volumes);
    const behaviors = options.behaviors.filter(({ id }) => form[id]).map(({ label }) => label);
    return {
      organization: {
        title: 'Organisation',
        rows: [
          ['Nom', form.organization],
          ['Type', form.structureType],
          ['Pays', form.country],
          ['Adresse', form.address],
        ],
      },
      contact: {
        title: 'Contact',
        rows: [['Nom', form.fullName], ['E-mail', form.email], ['Téléphone', form.phone]],
      },
      subscription: {
        title: 'Abonnement',
        rows: [
          ['Plan', plan.name],
          ['Essais cliniques', String(volumes.trials)],
          ['Utilisateurs', String(volumes.users)],
          ['Tarif estimé', Pricing.isPending(plan) ? INNOGEC_CONFIG.pricing.placeholderNote : Pricing.priceLabel(plan)],
        ],
      },
      configuration: {
        title: 'Configuration souhaitée',
        rows: [
          ['Instance', form.instanceName],
          ['Sous-domaine', form.subdomain],
          ['Langue', options.languages.find(({ value }) => value === form.language)?.label],
          ['Mise en service', form.startDate && Format.dayField(form.startDate)],
          ['Wording', wordingOf(form)],
          ['Comportement', behaviors.join(', ')],
          ['Préfacturation', form.preBilling && 'Demandée, modalités à confirmer'],
          ['Besoins de préfacturation', form.preBilling && form.preBillingNeeds],
          ['Couleur principale', form.color],
          ['Format de date', form.dateFormat],
          ['Logo', form.logoName],
        ],
      },
      message: {
        title: 'Commentaire du client',
        rows: [['Message', form.message]],
      },
    };
  }

  const escapeHtml = (text) => String(text).replace(/[&<>"]/g, (character) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[character]
  ));

  /* Récapitulatif autonome à télécharger. Il se présente comme un document de démonstration. */
  function summaryFile(request) {
    const blocks = Object.values(sections(request))
      .map(({ title, rows }) => ({ title, rows: rows.filter(([, value]) => value) }))
      .filter(({ rows }) => rows.length)
      .map(({ title, rows }) => `<h2>${title}</h2><table>${rows.map(([term, value]) => `<tr><th>${term}</th><td>${escapeHtml(value)}</td></tr>`).join('')}</table>`)
      .join('');
    const html = `<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><title>Récapitulatif ${request.reference}</title>
<style>body{max-width:720px;margin:40px auto;padding:0 20px;font:16px/1.5 sans-serif;color:#1f2937}table{width:100%;border-collapse:collapse}th,td{padding:8px 0;border-bottom:1px solid #ddd;text-align:left;vertical-align:top}th{width:220px;font-weight:400}</style>
<h1>Demande ${request.reference}</h1><p>Document de démonstration, sans valeur contractuelle. Envoyée le ${Format.dateTime(request.submittedAt)}.</p>${blocks}</html>`;
    return new Blob([html], { type: 'text/html' });
  }

  return { sections, summaryFile };
})();
