import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl } from '@angular/forms';

import { email } from '../../core/rules';
import { FieldComponent } from './field.component';
import { reveal } from '../forms';

@Component({
  imports: [FieldComponent],
  template: `<app-field fieldId="email" label="E-mail" hint="Professionnel" [required]="true" [control]="control" />`,
})
class Host {
  readonly control = new FormControl('', { nonNullable: true, validators: email });
}

describe('Field', () => {
  it('montre l’erreur seulement après le contrôle, reliée au champ', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const input = root.querySelector('input')!;
    expect(root.querySelectorAll('#email')).toHaveLength(1);
    expect(root.querySelector('.error')!.textContent).toBe('');

    expect(reveal([fixture.componentInstance.control])).toBe('Un champ est à corriger avant de continuer.');
    await fixture.whenStable();
    expect(root.querySelector('#email-error')!.textContent).toContain('Indiquez votre e-mail');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe('email-help email-error');

    input.value = 'a@b.fr';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(root.querySelector('.field')!.classList).toContain('is-valid');
  });
});
