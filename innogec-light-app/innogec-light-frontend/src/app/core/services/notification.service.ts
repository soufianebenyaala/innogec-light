import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { AppNotification } from '../models';
import { liveResource } from './live-resource';

const URL = '/api/notifications';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);

  /** À appeler à la création d'un composant ou d'un service : la lecture s'arrête avec lui. */
  watchAll() {
    return liveResource<AppNotification[]>(() => URL);
  }

  /** id absent : toutes les notifications. */
  async markRead(id?: number): Promise<void> {
    await firstValueFrom(this.http.post(id === undefined ? `${URL}/read` : `${URL}/${id}/read`, null));
  }
}
