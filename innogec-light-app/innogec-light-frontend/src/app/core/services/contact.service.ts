import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { ContactForm, ContactMessage } from '../models';
import { liveResource } from './live-resource';

/** Messages du formulaire de contact : envoi par le site, lecture par l'administration. */
@Injectable({ providedIn: 'root' })
export class ContactService {
  private readonly http = inject(HttpClient);

  async send(form: ContactForm): Promise<void> {
    await firstValueFrom(this.http.post('/api/contact', form));
  }

  /** À appeler à la création d'un composant : la lecture s'arrête avec lui. */
  watchMessages() {
    return liveResource<ContactMessage[]>(() => '/api/admin/messages');
  }

  async markHandled(id: number): Promise<void> {
    await firstValueFrom(this.http.post(`/api/admin/messages/${id}/handled`, null));
  }
}
