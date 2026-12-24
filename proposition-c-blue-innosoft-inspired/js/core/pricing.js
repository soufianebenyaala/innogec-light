/* Règles de plan et de prix. Le plan est toujours déduit des volumes. */
const Pricing = (() => {
  const { plans, pricing } = INNOGEC_CONFIG;
  const { plural } = Format;

  const isWithin = (value, limit) => limit === null || value <= limit;
  const findPlan = (id) => plans.find((plan) => plan.id === id);
  const previousPlan = (plan) => plans[plans.indexOf(plan) - 1];

  const recommend = ({ trials, users }) => plans.find((plan) => (
    isWithin(trials, plan.limits.trials) && isWithin(users, plan.limits.users)
  ));

  function priceLabel(plan) {
    if (plan.onQuote) return pricing.onQuote;
    if (plan.monthlyPrice === null) return `${pricing.placeholder} ${pricing.period}`;
    const amount = new Intl.NumberFormat('fr-FR', {
      style: 'currency', currency: pricing.currency, maximumFractionDigits: 2, minimumFractionDigits: 0,
    }).format(plan.monthlyPrice);
    return `${amount} ${pricing.period}`;
  }

  const isPending = (plan) => !plan.onQuote && plan.monthlyPrice === null;

  /* Montant proposé pour le règlement, ou null tant que le prix n’est pas renseigné. */
  function expectedAmount(planId) {
    const plan = findPlan(planId);
    return plan.onQuote || plan.monthlyPrice === null ? null : plan.monthlyPrice * PAYMENT_CONFIG.billing.monthsBilled;
  }

  const volumesLabel = ({ trials, users }) => `${plural(trials, 'essai')} · ${plural(users, 'utilisateur')}`;

  function limitLabels(plan) {
    if (plan.limits.trials !== null) {
      return [`Jusqu’à ${plural(plan.limits.trials, 'essai')}`, `Jusqu’à ${plural(plan.limits.users, 'utilisateur')}`];
    }
    const { limits } = previousPlan(plan);
    return [`Au-delà de ${plural(limits.trials, 'essai')} ou ${plural(limits.users, 'utilisateur')}`];
  }

  /* Explique la recommandation : quelle limite du plan inférieur est dépassée ? */
  function explain({ trials, users }) {
    const plan = recommend({ trials, users });
    const previous = previousPlan(plan);
    if (!previous) return `Vos volumes tiennent dans les limites du plan ${plan.name}.`;
    const exceeded = [];
    if (!isWithin(trials, previous.limits.trials)) exceeded.push(plural(previous.limits.trials, 'essai'));
    if (!isWithin(users, previous.limits.users)) exceeded.push(plural(previous.limits.users, 'utilisateur'));
    return `Vous dépassez la limite du plan ${previous.name} : ${exceeded.join(' et ')}.`;
  }

  /* Indique si une option fait partie du plan. On informe, on ne bloque pas. */
  function optionNote(option, plan) {
    const required = findPlan(option.fromPlan);
    return plans.indexOf(plan) >= plans.indexOf(required)
      ? `Prévu dans votre plan ${plan.name}`
      : `Prévu à partir du plan ${required.name}, à confirmer avec un commercial`;
  }

  return { recommend, findPlan, priceLabel, isPending, expectedAmount, volumesLabel, limitLabels, explain, optionNote };
})();
