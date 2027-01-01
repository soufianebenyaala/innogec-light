import { Component, ElementRef, effect, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';

import { Api } from '../core/api';
import { errorMessage } from '../core/auth';
import { CONTACT_TOPICS } from '../core/catalog';
import { OfferStore } from '../core/offer.store';
import * as rules from '../core/rules';
import { Field } from '../shared/field';
import { focusFirstError, reveal } from '../shared/forms';

@Component({
  selector: 'section[appContact]',
  imports: [Field, ReactiveFormsModule],
  template: `
    <div class="container">
      <div class="contact">
        <div>
          <h2>Parlez-nous de votre projet</h2>
          <p class="section__lead">Une question sur les plans, les volumes ou une fonction ? Un commercial reprend votre simulation avec vous.</p>
          <p><a href="mailto:Communication@innosoft.fr">Communication&#64;innosoft.fr</a></p>
        </div>
        <div>
          @if (sentBy(); as name) {
            <div class="panel contact__done">
              <h3 tabindex="-1">Votre message est envoyé</h3>
              <p>Merci {{ name }}. Notre équipe vous répondra par e-mail.</p>
              <button class="button button--outline" type="button" (click)="sentBy.set('')">Écrire un autre message</button>
            </div>
          } @else {
            <form class="panel contact__form" novalidate [formGroup]="form" (ngSubmit)="send()">
              <div class="fields">
                <app-field fieldId="contactName" label="Nom complet" autocomplete="name" [maxlength]="160" [required]="true" [control]="form.controls.name" />
                <app-field fieldId="contactEmail" label="E-mail professionnel" type="email" autocomplete="email" [required]="true" [control]="form.controls.email" />
                <app-field fieldId="contactOrganization" label="Organisation" autocomplete="organization" [maxlength]="160" [control]="form.controls.organization" />
                <app-field fieldId="contactTopic" label="Sujet" type="select" [options]="topics" [control]="form.controls.topic" />
              </div>
              <app-field fieldId="contactMessage" label="Message" type="textarea" [rows]="5" [maxlength]="4000" [required]="true" [control]="form.controls.message" />
              <div class="submit">
                <button class="button button--primary" type="submit" [disabled]="isBusy()">Envoyer mon message</button>
                <p class="form-status" role="alert">{{ status() }}</p>
              </div>
            </form>
          }
        </div>
      </div>
    </div>
  `,
})
export class Contact {
  protected readonly topics = CONTACT_TOPICS;
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', rules.required('Indiquez votre nom.')],
    email: ['', rules.email],
    organization: '',
    topic: CONTACT_TOPICS[0],
    message: ['', rules.required('Écrivez votre message.')],
  });
  protected readonly status = signal('');
  protected readonly isBusy = signal(false);
  /** Nom de la personne dont le message vient de partir. */
  protected readonly sentBy = signal('');
  private readonly api = inject(Api);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const { contactTopic } = inject(OfferStore);
    effect(() => this.form.controls.topic.setValue(contactTopic()));
  }

  protected async send(): Promise<void> {
    if (this.isBusy()) return;
    this.status.set(reveal(Object.values(this.form.controls)));
    if (this.status()) {
      focusFirstError(this.element);
      return;
    }
    this.isBusy.set(true);
    try {
      const values = this.form.getRawValue();
      await this.api.sendContact(values);
      this.form.reset();
      this.sentBy.set(values.name.trim());
      setTimeout(() => this.element.querySelector('h3')?.focus());
    } catch (error) {
      this.status.set(errorMessage(error));
    } finally {
      this.isBusy.set(false);
    }
  }
}
