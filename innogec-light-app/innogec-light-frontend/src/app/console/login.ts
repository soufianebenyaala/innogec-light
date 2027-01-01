import { Component, ElementRef, ViewEncapsulation, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { errorMessage } from '../core/auth';
import { ConfigStore } from '../core/config.store';
import * as rules from '../core/rules';
import { SessionStore } from '../core/session.store';
import { Field } from '../shared/field';
import { focusFirstError, reveal } from '../shared/forms';
import { GoogleButton } from '../shared/google-button';
import { Logo } from '../shared/logo';

const GOOGLE_ERRORS: Record<string, string> = {
  google: 'La connexion avec Google n’a pas abouti. Réessayez ou utilisez votre mot de passe.',
  compte: 'Un compte existe déjà avec cet e-mail. Connectez-vous avec votre mot de passe.',
};

@Component({
  selector: 'app-login',
  imports: [Field, GoogleButton, Logo, ReactiveFormsModule, RouterLink],
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../../styles/console.css', '../../styles/motion.css', '../../styles/console-theme.css'],
  host: { class: 'login-page' },
  template: `
    <main class="login">
      <section class="login__form">
        <a class="login__brand" routerLink="/"><app-logo label="Innogec Light, retour au site" [width]="236" [height]="42" /></a>
        <h1>Connectez-vous</h1>
        <p class="page-head__lead">Suivez vos demandes, vos paiements et vos documents.</p>
        <form [formGroup]="form" novalidate (ngSubmit)="submit()">
          <app-field fieldId="email" label="E-mail" type="email" autocomplete="username" [required]="true" [control]="form.controls.email" />
          <app-field fieldId="password" label="Mot de passe" type="password" autocomplete="current-password" [required]="true" [control]="form.controls.password" />
          <p class="form-status" role="alert">{{ status() }}</p>
          <button class="button button--primary" type="submit" [disabled]="isBusy()">Se connecter</button>
          @if (config().googleLogin) {
            <app-google-button [next]="next ?? ''" />
          }
        </form>
        @if (config().demo) {
          <section class="demo-accounts">
            <h2>Environnement de démonstration</h2>
            <p>Choisissez un profil fictif pour remplir le formulaire.</p>
            <ul>
              @for (account of demoAccounts; track account.email) {
                <li>
                  <div>
                    <strong>{{ account.label }}</strong>
                    <span>{{ account.email }}</span>
                    <span>{{ account.password }}</span>
                  </div>
                  <button class="button button--outline" type="button" [attr.aria-label]="'Remplir avec le compte ' + account.label" (click)="fill(account)">
                    Remplir
                  </button>
                </li>
              }
            </ul>
          </section>
        }
        <p>Pas encore de compte ? <a routerLink="/" fragment="demande">Faites votre demande</a>, votre espace se crée à l’envoi.</p>
        <a class="text-link" routerLink="/">Retour au site</a>
      </section>
      <aside class="login__aside" aria-hidden="true">
        <div class="login__art"><app-logo [markOnly]="true" /></div>
        <p>Votre demande, étape par étape.</p>
      </aside>
    </main>
  `,
})
export class Login {
  /** Page demandée avant la connexion. */
  readonly suite = input<string>();
  /** Échec renvoyé par le serveur au retour de Google. */
  readonly erreur = input<string>();

  protected readonly config = inject(ConfigStore).config;
  protected readonly demoAccounts = [
    { label: 'Client', email: 'customer@demo-innogec.fr', password: 'Demo123!' },
    { label: 'Administration', email: 'admin@demo-innogec.fr', password: 'Admin123!' },
  ];
  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', rules.email],
    password: ['', rules.required('Indiquez votre mot de passe.')],
  });
  protected readonly status = signal('');
  protected readonly isBusy = signal(false);
  protected next: string | undefined;
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  ngOnInit(): void {
    this.next = this.session.takeNext() || this.suite();
    // Retour de Google, ou personne déjà connectée.
    if (this.session.account()) void this.open(this.next);
    else if (this.erreur()) this.status.set(GOOGLE_ERRORS[this.erreur() ?? ''] ?? GOOGLE_ERRORS['google']);
  }

  protected fill({ email, password }: { email: string; password: string }): void {
    this.form.setValue({ email, password });
    this.status.set('');
  }

  protected async submit(): Promise<void> {
    if (this.isBusy()) return;
    if (reveal(Object.values(this.form.controls))) {
      focusFirstError(this.element);
      return;
    }
    this.isBusy.set(true);
    this.status.set('');
    try {
      const { email, password } = this.form.getRawValue();
      await this.session.login(email, password);
      await this.open(this.next);
    } catch (error) {
      this.status.set(errorMessage(error));
    } finally {
      this.isBusy.set(false);
    }
  }

  /** Seule une page de ce site, et de l'espace du compte connecté, est acceptée comme destination. */
  private open(next: string | undefined): Promise<boolean> {
    const home = this.session.home();
    const isAllowed = next === home || next?.startsWith(`${home}/`) || next?.startsWith('/?');
    return this.router.navigateByUrl(isAllowed && next ? next : home);
  }
}
