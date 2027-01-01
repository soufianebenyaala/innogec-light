import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { StoredDocument } from '../models';

@Injectable({ providedIn: 'root' })
export class DocumentService {
  private readonly http = inject(HttpClient);

  download({ id }: StoredDocument): Promise<Blob> {
    return firstValueFrom(this.http.get(`/api/documents/${id}`, { responseType: 'blob' }));
  }
}
