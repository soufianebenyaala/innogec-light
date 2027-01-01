import { Component, ElementRef, OnInit, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { errorMessage } from '../../core/error-message';
import { ConfigStore } from '../../core/config.store';
import * as rules from '../../core/rules';
import { SessionStore } from '../../core/session.store';
import { FieldComponent } from '../../shared/field/field.component';
import { focusFirstError, reveal } from '../../shared/forms';
import { GoogleButtonComponent } from '../../shared/google-button/google-button.component';
import { AuthPageComponent } from '../auth-page/auth-page.component';

const GOOGLE_ERRORS: Record<string, string> = {
  google: 'La connexion avec Google n’a pas abouti. Réessayez ou utilisez votre mot de passe.',
  compte: 'Un compte existe déjà avec cet e-mail. Connectez-vous avec votre mot de passe.',
};

@Component({
  selector: 'app-login',
  imports: [AuthPageComponent, FieldComponent, GoogleButtonComponent, ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent implements OnInit {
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
