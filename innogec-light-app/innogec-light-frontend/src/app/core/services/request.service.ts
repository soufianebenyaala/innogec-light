import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { RequestOrder, SubscriptionRequest } from '../models';
import { withJson } from './form-data';
import { liveResource } from './live-resource';

const URL = '/api/requests';

/** Demandes d'abonnement du client connecté. */
@Injectable({ providedIn: 'root' })
export class RequestService {
  private readonly http = inject(HttpClient);

  /** À appeler à la création d'un composant ou d'un service : la lecture s'arrête avec lui. */
  watchAll() {
    return liveResource<SubscriptionRequest[]>(() => URL);
  }

  watch(reference: () => string) {
    return liveResource<SubscriptionRequest>(() => `${URL}/${reference()}`);
  }

  get(reference: string): Promise<SubscriptionRequest> {
    return firstValueFrom(this.http.get<SubscriptionRequest>(`${URL}/${reference}`));
  }

  /** reference : brouillon à remplacer, ou null pour une nouvelle demande. */
  save(reference: string | null, order: RequestOrder, logo: File | null): Promise<SubscriptionRequest> {
    const body = withJson('order', order);
    if (logo) body.append('logo', logo);
    return firstValueFrom(reference ? this.http.put<SubscriptionRequest>(`${URL}/${reference}`, body) : this.http.post<SubscriptionRequest>(URL, body));
  }

  submit(reference: string): Promise<SubscriptionRequest> {
    return firstValueFrom(this.http.post<SubscriptionRequest>(`${URL}/${reference}/submit`, null));
  }

  async deleteDraft(reference: string): Promise<void> {
    await firstValueFrom(this.http.delete(`${URL}/${reference}`));
  }

  /** Répond à une demande d'informations de l'équipe. */
  async answer(reference: string, text: string, file: File | null): Promise<void> {
    const body = new FormData();
    body.append('text', text);
    if (file) body.append('file', file);
    await firstValueFrom(this.http.post(`${URL}/${reference}/answer`, body));
  }

  async comment(reference: string, text: string): Promise<void> {
    await firstValueFrom(this.http.post(`${URL}/${reference}/comments`, { text }));
  }
}
