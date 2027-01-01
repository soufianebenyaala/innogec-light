import { Component, ElementRef, effect, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';

import { ContactService } from '../../core/services/contact.service';
import { errorMessage } from '../../core/error-message';
import { CONTACT_TOPICS } from '../../core/catalog';
import { OfferStore } from '../../core/offer.store';
import * as rules from '../../core/rules';
import { FieldComponent } from '../../shared/field/field.component';
import { focusFirstError, reveal } from '../../shared/forms';

@Component({
  selector: 'section[appContact]',
  imports: [FieldComponent, ReactiveFormsModule],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.css',
})
export class ContactComponent {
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
  private readonly contactService = inject(ContactService);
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
      await this.contactService.send(values);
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
