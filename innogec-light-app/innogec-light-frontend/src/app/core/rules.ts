import { AbstractControl, ValidatorFn } from '@angular/forms';

import { parseAmount, today } from './format';

/** Règles de saisie. Chaque erreur porte son message : { message: '…' }. Le serveur applique les mêmes règles. */
const rule =
  (check: (value: string) => string): ValidatorFn =>
  (control: AbstractControl) => {
    const message = check(String(control.value ?? '').trim());
    return message ? { message } : null;
  };

export const required = (message: string) => rule((value) => (value ? '' : message));

export const email = rule((value) => {
  if (!value) return 'Indiquez votre e-mail professionnel.';
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(value) ? '' : 'Vérifiez le format, par exemple nom@organisation.fr.';
});

export const phone = rule((value) => {
  if (!value) return '';
  const digits = value.replace(/\D/g, '').length;
  return /^\+?[\d\s().-]+$/.test(value) && digits >= 8 && digits <= 15 ? '' : 'Saisissez 8 à 15 chiffres, par exemple +33 1 23 45 67 89.';
});

export const subdomain = rule((value) => {
  if (!value) return 'Indiquez le sous-domaine souhaité.';
  if (value.length > 63) return 'Le sous-domaine est limité à 63 caractères.';
  if (/[^a-z0-9-]/.test(value)) return 'Utilisez uniquement des minuscules sans accent, des chiffres et des tirets.';
  return /^-|-$/.test(value) ? 'Le sous-domaine ne peut ni commencer ni finir par un tiret.' : '';
});

export const notPast = rule((value) => (value && value < today() ? 'Choisissez une date à partir d’aujourd’hui.' : ''));
export const notFuture = rule((value) => (value > today() ? 'La date du paiement ne peut pas être dans le futur.' : ''));
export const newPassword = rule((value) => (value.length >= 10 && value.length <= 72 ? '' : 'Choisissez un mot de passe de 10 à 72 caractères.'));

export const accepted =
  (message: string): ValidatorFn =>
  (control) =>
    control.value ? null : { message };

/** Propose un sous-domaine à partir du nom de l'instance. */
export const toSubdomain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 63)
    .replace(/^-+|-+$/g, '');

export const amount = rule((value) => (Number.isNaN(parseAmount(value)) ? 'Indiquez un montant valide, par exemple 1200,50.' : ''));
