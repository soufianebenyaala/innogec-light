import { AbstractControl } from '@angular/forms';

/** Affiche les erreurs des champs et décrit ce qui reste à corriger. Renvoie '' si tout est correct. */
export function reveal(controls: AbstractControl[]): string {
  controls.forEach((control) => control.markAsTouched());
  const count = controls.filter(({ invalid }) => invalid).length;
  if (count === 0) return '';
  return count === 1 ? 'Un champ est à corriger avant de continuer.' : `${count} champs sont à corriger avant de continuer.`;
}

/** Place le curseur sur la première erreur, une fois la page à jour. */
export function focusFirstError(container: HTMLElement): void {
  setTimeout(() => container.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
}
