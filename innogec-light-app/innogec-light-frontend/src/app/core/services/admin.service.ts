import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { Activity, AdminAction, RequestSummary, SubscriptionRequest } from '../models';
import { liveResource } from './live-resource';

const URL = '/api/admin/requests';

/** Examen des demandes par l'administration. Les méthodes `watch` s'appellent à la création d'un composant. */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);

  watchRequests() {
    return liveResource<RequestSummary[]>(() => URL);
  }

  watchRequest(reference: () => string) {
    return liveResource<SubscriptionRequest>(() => `${URL}/${reference()}`);
  }

  watchActivity() {
    return liveResource<Activity[]>(() => '/api/admin/activity');
  }

  async decide(reference: string, action: AdminAction, message: string, amount: number | null): Promise<void> {
    await firstValueFrom(this.http.post(`${URL}/${reference}/decisions`, { action, message, amount }));
  }

  /** Message visible par le client. */
  async comment(reference: string, text: string): Promise<void> {
    await firstValueFrom(this.http.post(`${URL}/${reference}/comments`, { text }));
  }

  async addInternalComment(reference: string, text: string): Promise<void> {
    await firstValueFrom(this.http.post(`${URL}/${reference}/internal-comments`, { text }));
  }
}
