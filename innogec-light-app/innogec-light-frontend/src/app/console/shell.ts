import { Component, ElementRef, ViewEncapsulation, computed, inject, input, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { errorMessage } from '../core/auth';
import { ConfigStore } from '../core/config.store';
import { plural } from '../core/format';
import { IconName } from '../core/icons';
import { SessionStore } from '../core/session.store';
import { Dialog, Dialogs } from '../shared/dialog';
import { Icon } from '../shared/icon';
import { SkipLink } from '../shared/skip-link';
import { Toasts } from '../shared/toasts';
import { EmailBanner } from './email-banner';

export interface MenuItem {
  label: string;
  icon: IconName;
  path: string;
  /** Affiche le nombre de notifications non lues. */
  hasCount?: boolean;
}

/** Cadre commun des deux consoles : en-tête, menu latéral, déconnexion et fenêtre de confirmation. */
@Component({
  selector: 'app-shell',
  imports: [Dialog, EmailBanner, Icon, RouterLink, RouterLinkActive, RouterOutlet, SkipLink],
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../../styles/console.css', '../../styles/motion.css', '../../styles/console-theme.css'],
  host: {
    class: 'console is-entering',
    '[class.is-menu-open]': 'isMenuOpen()',
    '(document:keydown.escape)': 'isMenuOpen.set(false)',
    '(document:click)': 'closeUserMenu($event)',
  },
  template: `
    <app-skip-link />
    <header class="topbar">
      <button
        class="icon-button topbar__toggle"
        type="button"
        aria-controls="sidebar"
        [attr.aria-label]="isMenuOpen() ? 'Fermer le menu' : 'Ouvrir le menu'"
        [attr.aria-expanded]="isMenuOpen()"
        (click)="isMenuOpen.set(!isMenuOpen())"
      >
        <app-icon name="menu" />
      </button>
      <a class="topbar__brand" [routerLink]="session.home()"><img src="assets/logo-console.svg" alt="Innogec Light, tableau de bord" height="32" /></a>
      <span class="topbar__space">{{ space() }}</span>
      <span class="topbar__organization">{{ account()?.profile?.organization }}</span>
      @if (isCustomer()) {
        <a class="icon-button topbar__bell" routerLink="/espace/notifications" [attr.aria-label]="bellLabel()">
          <app-icon name="bell" />
          @if (unread()) {
            <span class="count" aria-hidden="true">{{ unread() }}</span>
          }
        </a>
      }
      <div #userMenu class="user-menu" (keydown.escape)="isUserMenuOpen.set(false); userButton.focus()">
        <button
          #userButton
          class="user-menu__button"
          type="button"
          aria-controls="user-menu"
          [attr.aria-expanded]="isUserMenuOpen()"
          [attr.aria-label]="'Menu de ' + name()"
          (click)="isUserMenuOpen.set(!isUserMenuOpen())"
        >
          <span class="avatar" aria-hidden="true">{{ initials() }}</span>
          <span class="user-menu__name">{{ name() }}</span>
        </button>
        <div class="user-menu__panel" id="user-menu" [hidden]="!isUserMenuOpen()" (click)="isUserMenuOpen.set(false)">
          <p class="user-menu__identity">
            <strong>{{ name() }}</strong>
            <span>{{ account()?.email }}</span>
          </p>
          @if (isCustomer()) {
            <a routerLink="/espace/profil"><app-icon name="user" />Mon profil</a>
          }
          <a routerLink="/"><app-icon name="external" />Voir le site public</a>
          <button class="user-menu__logout" type="button" (click)="logout()"><app-icon name="logout" /><span>Déconnexion</span></button>
        </div>
      </div>
    </header>

    <aside class="sidebar" id="sidebar" (click)="isMenuOpen.set(false)">
      <nav aria-label="Menu de la console">
        <ul>
          @for (item of menu(); track item.path) {
            <li>
              <a [routerLink]="item.path" routerLinkActive ariaCurrentWhenActive="page" [routerLinkActiveOptions]="{ exact: item.path === session.home() }">
                <app-icon [name]="item.icon" />
                <span>{{ item.label }}</span>
                @if (item.hasCount && unread()) {
                  <span class="count">{{ unread() }}</span>
                }
              </a>
            </li>
          }
        </ul>
      </nav>
      <div class="sidebar__foot">
        @if (isCustomer()) {
          <a class="sidebar__action" routerLink="/" fragment="simulateur"><app-icon name="plus" /><span>Nouvelle demande</span></a>
        }
        <button class="sidebar__logout" type="button" (click)="logout()"><app-icon name="logout" /><span>Déconnexion</span></button>
      </div>
    </aside>

    <main #content class="content" id="contenu" tabindex="-1">
      @if (config().demo) {
        <p class="demo-banner">
          <app-icon name="info" />
          <span>Environnement de démonstration : données fictives et mots de passe publics. N’y déposez aucun vrai document.</span>
        </p>
      }
      @if (isCustomer() && !account()?.emailVerified) {
        <app-email-banner />
      }
      <router-outlet />
    </main>
    <div class="scrim" (click)="isMenuOpen.set(false)"></div>
    @if (dialogs.current(); as options) {
      <app-dialog [options]="options" />
    }
  `,
})
export class Shell {
  readonly menu = input.required<MenuItem[]>();
  readonly space = input.required<string>();
  readonly unread = input(0);

  protected readonly session = inject(SessionStore);
  protected readonly dialogs = inject(Dialogs);
  protected readonly config = inject(ConfigStore).config;
  protected readonly account = this.session.account;
  protected readonly isCustomer = this.session.isCustomer;
  protected readonly isMenuOpen = signal(false);
  protected readonly isUserMenuOpen = signal(false);
  protected readonly name = computed(() => this.account()?.profile.fullName ?? '');
  protected readonly initials = computed(() =>
    this.name()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join(''),
  );
  protected readonly bellLabel = computed(() => (this.unread() ? `Notifications, ${plural(this.unread(), 'non lue')}` : 'Notifications'));
  private readonly userMenu = viewChild.required<ElementRef<HTMLElement>>('userMenu');
  private readonly router = inject(Router);
  private readonly toasts = inject(Toasts);
  private readonly content = viewChild.required<ElementRef<HTMLElement>>('content');

  constructor() {
    // Une application à page unique doit annoncer elle-même le changement de page.
    this.router.events.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event instanceof NavigationEnd && event.id > 1 && !event.urlAfterRedirects.includes('#')) {
        this.content().nativeElement.focus({ preventScroll: true });
      }
    });
  }

  protected closeUserMenu(event: Event): void {
    if (!this.userMenu().nativeElement.contains(event.target as Node)) this.isUserMenuOpen.set(false);
  }

  protected async logout(): Promise<void> {
    try {
      await this.session.logout();
      await this.router.navigate(['/connexion']);
    } catch (error) {
      this.toasts.show(errorMessage(error), 'danger');
    }
  }
}
