import { FormControl, ValidatorFn } from '@angular/forms';

import { today } from './format';
import * as rules from './rules';

const isAccepted = (rule: ValidatorFn, value: string) => rule(new FormControl(value)) === null;

describe('règles de saisie', () => {
  it.each(['a@b.fr', 'prenom.nom@sous.domaine.org'])('accepte l’e-mail %s', (value) => expect(isAccepted(rules.email, value)).toBe(true));
  it.each(['', 'a@b', 'a b@c.fr', 'a@@b.fr', 'a@b..fr'])('refuse l’e-mail « %s »', (value) => expect(isAccepted(rules.email, value)).toBe(false));

  it.each(['', '+33 1 23 45 67 89'])('accepte le téléphone « %s »', (value) => expect(isAccepted(rules.phone, value)).toBe(true));
  it.each(['12', 'abcdefgh'])('refuse le téléphone %s', (value) => expect(isAccepted(rules.phone, value)).toBe(false));

  it.each(['chu-exemple', 'a1'])('accepte le sous-domaine %s', (value) => expect(isAccepted(rules.subdomain, value)).toBe(true));
  it.each(['', '-chu', 'chu-', 'CHU', 'hôpital', 'a'.repeat(64)])('refuse le sous-domaine « %s »', (value) => expect(isAccepted(rules.subdomain, value)).toBe(false));

  it('propose un sous-domaine valable', () => {
    expect(rules.toSubdomain(' Hôpital d’Été n° 2 ! ')).toBe('hopital-d-ete-n-2');
  });

  it('contrôle les dates', () => {
    expect(isAccepted(rules.notPast, today())).toBe(true);
    expect(isAccepted(rules.notPast, '2020-01-01')).toBe(false);
    expect(isAccepted(rules.notFuture, '2999-01-01')).toBe(false);
  });

  it('donne un message affichable', () => {
    expect(rules.newPassword(new FormControl('court'))).toEqual({ message: 'Choisissez un mot de passe de 10 à 72 caractères.' });
  });
});
