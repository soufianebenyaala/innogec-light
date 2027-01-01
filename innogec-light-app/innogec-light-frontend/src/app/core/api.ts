import { HttpClient, httpResource } from '@angular/common/http';
import { DestroyRef, Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { AdminAction, ContactForm, PaymentDeclaration, RequestOrder, StoredDocument, SubscriptionRequest } from './models';

/** Écritures de l'API. Les lectures passent par `liveResource`. */
@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);

  /** reference : brouillon à remplacer, ou null pour une nouvelle demande. */
  saveOrder(reference: string | null, order: RequestOrder, logo: File | null): Promise<SubscriptionRequest> {
    const body = withJson('order', order);
    if (logo) body.append('logo', logo);
    return firstValueFrom(
      reference ? this.http.put<SubscriptionRequest>(`/api/requests/${reference}`, body) : this.http.post<SubscriptionRequest>('/api/requests', body),
    );
  }

  request(reference: string): Promise<SubscriptionRequest> {
    return firstValueFrom(this.http.get<SubscriptionRequest>(`/api/requests/${reference}`));
  }

  submit(reference: string): Promise<SubscriptionRequest> {
    return firstValueFrom(this.http.post<SubscriptionRequest>(`/api/requests/${reference}/submit`, null));
  }

  deleteDraft(reference: string) {
    return firstValueFrom(this.http.delete(`/api/requests/${reference}`));
  }

  submitProof(reference: string, payment: PaymentDeclaration, file: File) {
    const body = withJson('payment', payment);
    body.append('file', file);
    return this.post(`/api/requests/${reference}/proofs`, body);
  }

  answer(reference: string, text: string, file: File | null) {
    const body = new FormData();
    body.append('text', text);
    if (file) body.append('file', file);
    return this.post(`/api/requests/${reference}/answer`, body);
  }

  comment(reference: string, text: string) {
    return this.post(`/api/requests/${reference}/comments`, { text });
  }

  /** id absent : toutes les notifications. */
  markRead(id?: number) {
    return this.post(id === undefined ? '/api/notifications/read' : `/api/notifications/${id}/read`);
  }

  decide(reference: string, action: AdminAction, message: string, amount: number | null) {
    return this.post(`/api/admin/requests/${reference}/decisions`, { action, message, amount });
  }

  commentAsAdmin(reference: string, text: string) {
    return this.post(`/api/admin/requests/${reference}/comments`, { text });
  }

  addInternalComment(reference: string, text: string) {
    return this.post(`/api/admin/requests/${reference}/internal-comments`, { text });
  }

  sendContact(form: ContactForm) {
    return this.post('/api/contact', form);
  }

  markHandled(id: number) {
    return this.post(`/api/admin/messages/${id}/handled`);
  }

  file({ id }: StoredDocument): Promise<Blob> {
    return firstValueFrom(this.http.get(`/api/documents/${id}`, { responseType: 'blob' }));
  }

  private post(url: string, body: unknown = null) {
    return firstValueFrom(this.http.post(url, body));
  }
}

function withJson(name: string, value: unknown): FormData {
  const body = new FormData();
  body.append(name, new Blob([JSON.stringify(value)], { type: 'application/json' }));
  return body;
}

/** Données relues quand l'onglet redevient visible : un client et l'administration avancent chacun de leur côté. */
export function liveResource<T>(url: () => string | undefined) {
  const resource = httpResource<T>(url);
  const reload = () => {
    if (!document.hidden) resource.reload();
  };
  document.addEventListener('visibilitychange', reload);
  inject(DestroyRef).onDestroy(() => document.removeEventListener('visibilitychange', reload));
  return resource;
}
