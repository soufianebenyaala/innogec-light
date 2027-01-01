import { IconName } from './icons';

/**
 * Textes commerciaux et choix du formulaire. Les limites et les prix des plans viennent du serveur
 * (application.yml). Les plans sont reconnus par leur identifiant.
 */
export interface PlanPresentation {
  highlighted?: boolean;
  features: string[];
  cta: string;
  toContact?: boolean;
  /** Volumes reportés dans le simulateur quand le visiteur choisit ce plan. */
  preset: { trials: number; users: number };
}

export const PLAN_PRESENTATIONS: Record<string, PlanPresentation> = {
  essentiel: {
    features: ['Suivi des essais, inclusions et visites', 'Wording personnalisable', 'Support par e-mail'],
    cta: 'Choisir Essentiel',
    preset: { trials: 10, users: 10 },
  },
  pro: {
    highlighted: true,
    features: ['Tout Essentiel', 'Comportement et affichage des champs', 'Statistiques et exports', 'Support prioritaire'],
    cta: 'Choisir Pro',
    preset: { trials: 50, users: 50 },
  },
  entreprise: {
    features: ['Tout Pro', 'Préfacturation', 'Interfaçage DPI / e-CRF', 'Accompagnement dédié'],
    cta: 'Nous contacter',
    toContact: true,
    preset: { trials: 100, users: 100 },
  },
};

/** `fromPlan` : premier plan qui inclut la fonction. */
export const FEATURES: { icon: IconName; title: string; text: string; fromPlan: string }[] = [
  { icon: 'clipboard', title: 'Suivi des essais', text: 'Retrouvez vos essais, vos inclusions et vos visites au même endroit.', fromPlan: 'essentiel' },
  { icon: 'type', title: 'Wording personnalisable', text: 'Remplacez « Essai », « Patient » ou « Visite » par vos propres termes.', fromPlan: 'essentiel' },
  { icon: 'sliders', title: 'Champs configurables', text: 'Adaptez le comportement et l’affichage de certains champs.', fromPlan: 'pro' },
  { icon: 'chart', title: 'Statistiques et exports', text: 'Consultez vos chiffres et exportez vos données.', fromPlan: 'pro' },
  { icon: 'receipt', title: 'Préfacturation', text: 'Une fonction réservée au plan Entreprise, à cadrer avec un commercial.', fromPlan: 'entreprise' },
  { icon: 'link', title: 'Interfaçage DPI / e-CRF', text: 'Reliez Innogec Light à vos outils, avec un accompagnement dédié.', fromPlan: 'entreprise' },
];

export const SIMULATOR = { defaults: { trials: 10, users: 8 }, min: 1, sliderMax: 200, inputMax: 9999 };

export const INSTANCE_COLORS = [
  { value: '#116344', label: 'Vert' },
  { value: '#1F5F8B', label: 'Bleu' },
  { value: '#8A3B5E', label: 'Prune' },
  { value: '#2B2B33', label: 'Anthracite' },
];

export type WordField = 'trialLabel' | 'patientLabel' | 'visitLabel';

/** Démonstration « Essayez avec vos mots ». Le premier terme est celui d'Innogec. */
export const DEMO_WORDS: { field: WordField; legend: string; options: string[] }[] = [
  { field: 'trialLabel', legend: 'Vous dites', options: ['Essai', 'Étude', 'Protocole'] },
  { field: 'patientLabel', legend: 'Vous suivez', options: ['Patient', 'Participant', 'Sujet'] },
  { field: 'visitLabel', legend: 'Vous planifiez', options: ['Visite', 'Consultation', 'Rendez-vous'] },
];

export const CONTACT_TOPICS = ['Choisir un plan', 'Plan Entreprise et devis', 'Fonctionnalités', 'Autre question'];
export const STRUCTURE_TYPES = ['Centre investigateur', 'Promoteur / CRO / Biotech'];
export const LANGUAGES = [
  { value: 'fr', label: 'Français' },
  { value: 'en', label: 'Anglais' },
];
export const DATE_FORMATS = ['JJ/MM/AAAA', 'AAAA-MM-JJ'];

/** Hors du plan choisi, une option est signalée mais pas bloquée. À valider par Innosoft. */
export interface FormOption {
  id: 'mandatoryCriteria' | 'visitAlerts' | 'preBilling';
  label: string;
  fromPlan: string;
}
export const BEHAVIORS: FormOption[] = [
  { id: 'mandatoryCriteria', label: 'Critères d’inclusion obligatoires', fromPlan: 'pro' },
  { id: 'visitAlerts', label: 'Alertes de visites', fromPlan: 'pro' },
];
export const PRE_BILLING: FormOption = { id: 'preBilling', label: 'Activer la préfacturation', fromPlan: 'entreprise' };

export const PAYMENT_METHODS = [
  { value: 'BANK_TRANSFER', label: 'Virement bancaire' },
  { value: 'OTHER', label: 'Autre moyen convenu avec notre équipe' },
];
