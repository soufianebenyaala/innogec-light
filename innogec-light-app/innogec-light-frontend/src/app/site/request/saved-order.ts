import { RequestForm, Volumes } from '../../core/models';

const KEY = 'innogec-light:order';

/** Demande en cours, gardée le temps d'un aller-retour chez Google. Le logo n'en fait pas partie. */
export interface SavedOrder extends Volumes {
  form: RequestForm;
}

export const saveOrderForReturn = (order: SavedOrder) => sessionStorage.setItem(KEY, JSON.stringify(order));

/** Lue une seule fois. */
export function takeSavedOrder(): SavedOrder | null {
  const text = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  try {
    return JSON.parse(text ?? 'null') as SavedOrder | null;
  } catch {
    return null;
  }
}
