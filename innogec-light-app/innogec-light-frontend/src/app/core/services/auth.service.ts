import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { Account, Profile } from '../models';

export interface Session {
  account: Account | null;
  canRefresh: boolean;
}

/** Appels de connexion et de compte. Les pages passent par `SessionStore`, qui garde la personne connectée. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  session(): Promise<Session> {
    return firstValueFrom(this.http.get<Session>('/api/auth/session'));
  }

  login(email: string, password: string): Promise<void> {
    return this.post('/api/auth/login', { email, password });
  }

  register(email: string, password: string, profile: Profile): Promise<void> {
    return this.post('/api/auth/register', { email, password, profile });
  }

  refresh(): Promise<void> {
    return this.post('/api/auth/refresh');
  }

  logout(): Promise<void> {
    return this.post('/api/auth/logout');
  }

  verifyEmail(token: string): Promise<void> {
    return this.post('/api/auth/verify-email', { token });
  }

  resendVerification(): Promise<void> {
    return this.post('/api/verification-email');
  }

  forgotPassword(email: string): Promise<void> {
    return this.post('/api/auth/forgot-password', { email });
  }

  resetPassword(token: string, password: string): Promise<void> {
    return this.post('/api/auth/reset-password', { token, password });
  }

  async saveProfile(profile: Profile): Promise<void> {
    await firstValueFrom(this.http.put('/api/profile', profile));
  }

  /** Quitte le site pour Google. */
  openGoogle(): void {
    window.location.assign('/api/auth/oauth2/google');
  }

  private async post(url: string, body: unknown = null): Promise<void> {
    await firstValueFrom(this.http.post(url, body));
  }
}
