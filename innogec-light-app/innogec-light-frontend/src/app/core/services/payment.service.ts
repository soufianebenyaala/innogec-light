import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { PaymentDeclaration } from '../models';
import { withJson } from './form-data';

/** Paiements du client. La vérification reste faite à la main par l'équipe. */
@Injectable({ providedIn: 'root' })
export class PaymentService {
  private readonly http = inject(HttpClient);

  async submitProof(reference: string, payment: PaymentDeclaration, file: File): Promise<void> {
    const body = withJson('payment', payment);
    body.append('file', file);
    await firstValueFrom(this.http.post(`/api/requests/${reference}/proofs`, body));
  }
}
