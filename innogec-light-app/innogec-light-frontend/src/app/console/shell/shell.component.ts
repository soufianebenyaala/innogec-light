import { Component, ElementRef, ViewEncapsulation, computed, inject, input, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { errorMessage } from '../../core/error-message';
import { ConfigStore } from '../../core/config.store';
import { plural } from '../../core/format';
import { IconName } from '../../core/icons';
import { SessionStore } from '../../core/session.store';
import { DialogComponent } from '../../shared/dialog/dialog.component';
import { DialogService } from '../../shared/dialog.service';
import { IconComponent } from '../../shared/icon/icon.component';
import { SkipLinkComponent } from '../../shared/skip-link/skip-link.component';
import { ToastService } from '../../shared/toast.service';
import { EmailBannerComponent } from '../email-banner/email-banner.component';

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
  imports: [DialogComponent, EmailBannerComponent, IconComponent, RouterLink, RouterLinkActive, RouterOutlet, SkipLinkComponent],
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../../../styles/console.css', '../../../styles/motion.css', '../../../styles/console-theme.css', './shell.component.css'],
  host: {
    class: 'console is-entering',
    '[class.is-menu-open]': 'isMenuOpen()',
    '(document:keydown.escape)': 'isMenuOpen.set(false)',
    '(document:click)': 'closeUserMenu($event)',
  },
  templateUrl: './shell.component.html',
})
export class ShellComponent {
  readonly menu = input.required<MenuItem[]>();
  readonly space = input.required<string>();
  readonly unread = input(0);

  protected readonly session = inject(SessionStore);
  protected readonly dialogs = inject(DialogService);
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
  private readonly toasts = inject(ToastService);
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
