import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';

import { Account, Profile, Role } from './models';
import { AuthService } from './services/auth.service';

const NEXT_KEY = 'innogec-light:next';

/**
 * Personne connectée. Les jetons sont dans des cookies que JavaScript ne peut pas lire :
 * ce service ne connaît que le compte, et demande leur renouvellement quand il le faut.
 */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly auth = inject(AuthService);
  private readonly current = signal<Account | null>(null);
  private refreshing: Promise<boolean> | null = null;

  readonly account = this.current.asReadonly();
  readonly isCustomer = computed(() => this.current()?.role === 'CUSTOMER');
  readonly home = computed(() => homeOf(this.current()?.role));

  async load(): Promise<void> {
    try {
      const session = await this.auth.session();
      const isResumed = !session.account && session.canRefresh && (await this.refresh());
      this.current.set(isResumed ? (await this.auth.session()).account : session.account);
    } catch {
      this.current.set(null);
    }
  }

  async login(email: string, password: string): Promise<void> {
    await this.auth.login(email, password);
    await this.load();
  }

  async register(email: string, password: string, profile: Profile): Promise<void> {
    await this.auth.register(email, password, profile);
    await this.load();
  }

  async logout(): Promise<void> {
    await this.auth.logout();
    this.current.set(null);
  }

  async saveProfile(profile: Profile): Promise<void> {
    await this.auth.saveProfile(profile);
    await this.load();
  }

  async confirmEmail(token: string): Promise<void> {
    await this.auth.verifyEmail(token);
    await this.update();
  }

  async resendConfirmation(): Promise<void> {
    await this.auth.resendVerification();
  }

  async forgotPassword(email: string): Promise<void> {
    await this.auth.forgotPassword(email);
  }

  /** Termine toutes les connexions du compte, y compris celle de ce navigateur. */
  async resetPassword(token: string, password: string): Promise<void> {
    await this.auth.resetPassword(token, password);
    this.current.set(null);
  }

  /** Relit le compte connecté. Un échec passager ne change rien. */
  async update(): Promise<void> {
    const session = await this.auth.session().catch(() => null);
    if (session?.account) this.current.set(session.account);
  }

  /** Renouvelle les jetons. Les appels simultanés partagent la même demande. Renvoie false si la connexion est terminée. */
  refresh(): Promise<boolean> {
    this.refreshing ??= this.auth
      .refresh()
      .then(
        () => true,
        (error: HttpErrorResponse) => {
          if (error.status === 401) return false;
          throw error; // Une coupure du réseau ne termine pas la connexion.
        },
      )
      .finally(() => (this.refreshing = null));
    return this.refreshing;
  }

  clear(): void {
    this.current.set(null);
  }

  /** Quitte le site pour Google. `next` : page à ouvrir au retour. */
  loginWithGoogle(next: string): void {
    sessionStorage.setItem(NEXT_KEY, next);
    this.auth.openGoogle();
  }

  /** Page demandée avant de partir chez Google, lue une seule fois. */
  takeNext(): string | null {
    const next = sessionStorage.getItem(NEXT_KEY);
    sessionStorage.removeItem(NEXT_KEY);
    return next;
  }
}

export const homeOf = (role: Role | undefined) => (role === 'ADMIN' ? '/administration' : '/espace');
