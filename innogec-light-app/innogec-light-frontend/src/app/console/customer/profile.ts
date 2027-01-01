import { Component, ElementRef, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';

import { errorMessage } from '../../core/auth';
import * as rules from '../../core/rules';
import { SessionStore } from '../../core/session.store';
import { Field } from '../../shared/field';
import { focusFirstError, reveal } from '../../shared/forms';
import { Toasts } from '../../shared/toasts';

@Component({
  selector: 'app-customer-profile',
  imports: [Field, ReactiveFormsModule],
  host: { class: 'page' },
  template: `
    <div class="page-head">
      <div>
        <h1>Profil</h1>
        <p class="page-head__lead">Ces coordonnées préremplissent vos prochaines demandes.</p>
      </div>
    </div>
    <form class="panel form-panel" [formGroup]="form" novalidate (ngSubmit)="save()">
      <div class="fields">
        <app-field fieldId="fullName" label="Nom du contact" autocomplete="name" [maxlength]="160" [required]="true" [control]="form.controls.fullName" />
        <app-field fieldId="organization" label="Organisation" autocomplete="organization" [maxlength]="160" [required]="true" [control]="form.controls.organization" />
        <app-field
          fieldId="contactEmail"
          label="E-mail de contact"
          type="email"
          autocomplete="email"
          [required]="true"
          [control]="form.controls.contactEmail"
          [hint]="'Votre e-mail de connexion reste ' + session.account()?.email + '.'"
        />
        <app-field fieldId="phone" label="Téléphone" type="tel" autocomplete="tel" [maxlength]="40" [control]="form.controls.phone" />
        <app-field fieldId="address" label="Adresse" autocomplete="street-address" [maxlength]="300" [control]="form.controls.address" />
        <app-field fieldId="country" label="Pays" autocomplete="country-name" [maxlength]="100" [required]="true" [control]="form.controls.country" />
      </div>
      <p class="form-status" role="alert">{{ status() }}</p>
      <div class="actions">
        <button class="button button--primary" type="submit" [disabled]="isBusy()">Enregistrer</button>
        <button class="button button--outline" type="button" (click)="reset()">Annuler les modifications</button>
      </div>
    </form>
  `,
})
export class CustomerProfile {
  protected readonly session = inject(SessionStore);
  protected readonly status = signal('');
  protected readonly isBusy = signal(false);
  protected readonly form = inject(NonNullableFormBuilder).group({
    fullName: ['', rules.required('Indiquez le nom du contact.')],
    organization: ['', rules.required('Indiquez le nom de votre organisation.')],
    contactEmail: ['', rules.email],
    phone: ['', rules.phone],
    address: [''],
    country: ['', rules.required('Indiquez votre pays.')],
  });
  private readonly toasts = inject(Toasts);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    this.reset();
  }

  protected reset(): void {
    this.form.reset(this.session.account()?.profile);
    this.status.set('');
  }

  protected async save(): Promise<void> {
    if (this.isBusy()) return;
    this.status.set(reveal(Object.values(this.form.controls)));
    if (this.status()) {
      focusFirstError(this.element);
      return;
    }
    this.isBusy.set(true);
    try {
      await this.session.saveProfile(this.form.getRawValue());
      this.reset();
      this.toasts.show('Votre profil est enregistré.');
    } catch (error) {
      this.status.set(errorMessage(error));
    } finally {
      this.isBusy.set(false);
    }
  }
}
