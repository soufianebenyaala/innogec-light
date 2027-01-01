import { FormOption } from './catalog';
import { formatAmount, plural } from './format';
import { Plan, Volumes } from './models';

/** Règles des plans. Le plan est toujours déduit des volumes, et le serveur refait ce calcul à l'envoi. */
const isWithin = (value: number, limit: number | null) => limit === null || value <= limit;

export const recommendPlan = (plans: Plan[], { trials, users }: Volumes) =>
  plans.find((plan) => isWithin(trials, plan.maxTrials) && isWithin(users, plan.maxUsers)) ?? plans[plans.length - 1];

/** Un plan retiré de la configuration garde son identifiant comme nom. */
export const planName = (plans: Plan[], id: string) => plans.find((plan) => plan.id === id)?.name ?? id;

export const isPricePending = (plan: Plan) => !plan.onQuote && plan.monthlyPrice === null;

export const PRICE_PENDING_NOTE = 'Tarif à définir';

export function priceLabel(plan: Plan): string {
  if (plan.onQuote) return 'Sur devis';
  return plan.monthlyPrice === null ? '[PRIX] / mois' : `${formatAmount(plan.monthlyPrice, { hideZeroCents: true })} / mois`;
}

export const volumesLabel = ({ trials, users }: Volumes) => `${plural(trials, 'essai')} · ${plural(users, 'utilisateur')}`;

export function limitLabels(plans: Plan[], plan: Plan): string[] {
  if (plan.maxTrials !== null && plan.maxUsers !== null) {
    return [`Jusqu’à ${plural(plan.maxTrials, 'essai')}`, `Jusqu’à ${plural(plan.maxUsers, 'utilisateur')}`];
  }
  const previous = plans[plans.indexOf(plan) - 1];
  return previous ? [`Au-delà de ${plural(previous.maxTrials ?? 0, 'essai')} ou ${plural(previous.maxUsers ?? 0, 'utilisateur')}`] : [];
}

/** Explique le plan conseillé : quelle limite du plan inférieur est dépassée ? */
export function explainPlan(plans: Plan[], volumes: Volumes): string {
  const plan = recommendPlan(plans, volumes);
  const previous = plans[plans.indexOf(plan) - 1];
  if (!previous) return `Vos volumes tiennent dans les limites du plan ${plan.name}.`;
  const exceeded: string[] = [];
  if (!isWithin(volumes.trials, previous.maxTrials)) exceeded.push(plural(previous.maxTrials ?? 0, 'essai'));
  if (!isWithin(volumes.users, previous.maxUsers)) exceeded.push(plural(previous.maxUsers ?? 0, 'utilisateur'));
  return `Vous dépassez la limite du plan ${previous.name} : ${exceeded.join(' et ')}.`;
}

export function optionNote(plans: Plan[], option: FormOption, plan: Plan): string {
  const required = plans.find(({ id }) => id === option.fromPlan);
  if (!required || plans.indexOf(plan) >= plans.indexOf(required)) return `Prévu dans votre plan ${plan.name}`;
  return `Prévu à partir du plan ${required.name}, à confirmer avec un commercial`;
}
