import { Component, DestroyRef, ElementRef, afterNextRender, afterRenderEffect, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';

import { IconName } from '../core/icons';
import { SessionStore } from '../core/session.store';
import { Icon } from '../shared/icon';
import { Logo } from '../shared/logo';

interface NavItem {
  id: string;
  label: string;
  links?: { id: string; icon: IconName; label: string; text: string }[];
}

const NAV: NavItem[] = [
  { id: 'accueil', label: 'Accueil' },
  {
    id: 'fonctionnalites',
    label: 'Fonctionnalités',
    links: [
      { id: 'avantages', icon: 'check', label: 'Avantages', text: 'Pourquoi choisir Innogec Light' },
      { id: 'vocabulaire', icon: 'type', label: 'Démonstration', text: 'Essayez l’instance avec vos mots' },
      { id: 'offre', icon: 'link', label: 'Innogec et Innogec Light', text: 'La même solution, une autre offre' },
    ],
  },
  { id: 'etapes', label: 'Comment ça marche' },
  {
    id: 'tarifs',
    label: 'Tarifs',
    links: [
      { id: 'simulateur', icon: 'sliders', label: 'Simulateur', text: 'Trouvez le plan adapté à vos volumes' },
      { id: 'faq', icon: 'message', label: 'Questions fréquentes', text: 'Plans, paiement et délais' },
    ],
  },
  { id: 'contact', label: 'Contact' },
];

const CLOSE_DELAY = 140; // Laisse le temps de passer du lien au panneau.

/** Navigation du site : sous-menus, menu mobile, rubrique active et accès au compte. */
@Component({
  selector: 'header[appSiteHeader]',
  imports: [Icon, Logo, RouterLink],
  host: {
    '(document:click)': 'closeOutside($event)',
    '(document:keydown.escape)': 'closeMenu()',
  },
  template: `
    <div class="container header__inner">
      <a class="brand" routerLink="/" fragment="accueil"><app-logo label="Innogec Light, haut de page" [width]="203" [height]="36" /></a>
      <button
        #toggle
        class="menu-toggle"
        type="button"
        aria-controls="main-nav"
        [attr.aria-label]="isMenuOpen() ? 'Fermer le menu' : 'Ouvrir le menu'"
        [attr.aria-expanded]="isMenuOpen()"
        (click)="isMenuOpen.set(!isMenuOpen())"
      >
        <span></span><span></span><span></span>
      </button>
      <nav #nav class="nav" id="main-nav" aria-label="Navigation principale" [class.is-open]="isMenuOpen()">
        <span #indicator class="nav__indicator" aria-hidden="true"></span>
        @for (item of items; track item.id) {
          @if (item.links) {
            <div
              class="nav__group"
              [attr.data-section]="item.id"
              (pointerenter)="hover($event, item.id)"
              (pointerleave)="leave($event)"
              (focusout)="blur($event)"
              (keydown.escape)="closeGroup($event, item.id, more)"
            >
              <a routerLink="/" [fragment]="item.id" [attr.aria-current]="active() === item.id || null" (click)="closeAll()">{{ item.label }}</a>
              <button
                #more
                class="nav__more"
                type="button"
                [attr.aria-controls]="'menu-' + item.id"
                [attr.aria-label]="'Rubriques de « ' + item.label + ' »'"
                [attr.aria-expanded]="openGroup() === item.id"
                (click)="toggleGroup($event, item.id)"
              >
                <app-icon name="chevron" />
              </button>
              <div class="nav__panel" [id]="'menu-' + item.id">
                @for (link of item.links; track link.id) {
                  <a routerLink="/" [fragment]="link.id" (click)="closeAll()">
                    <app-icon [name]="link.icon" />
                    <span><strong>{{ link.label }}</strong><small>{{ link.text }}</small></span>
                  </a>
                }
              </div>
            </div>
          } @else {
            <a routerLink="/" [fragment]="item.id" [attr.data-section]="item.id" [attr.aria-current]="active() === item.id || null" (click)="closeAll()">{{ item.label }}</a>
          }
        }
        @if (session.account()) {
          <a class="nav__account" [routerLink]="session.home()">Mon compte</a>
        } @else {
          <a class="nav__account" routerLink="/connexion">Connexion</a>
        }
        <a class="button button--primary" routerLink="/" fragment="demande" (click)="closeAll()">Commencer</a>
      </nav>
    </div>
    <span class="scroll-progress" aria-hidden="true"></span>
  `,
})
export class SiteHeader {
  protected readonly session = inject(SessionStore);
  protected readonly items = NAV;
  protected readonly isMenuOpen = signal(false);
  protected readonly openGroup = signal<string | null>(null);
  protected readonly active = signal<string | null>(null);

  private readonly toggle = viewChild.required<ElementRef<HTMLButtonElement>>('toggle');
  private readonly nav = viewChild.required<ElementRef<HTMLElement>>('nav');
  private readonly indicator = viewChild.required<ElementRef<HTMLElement>>('indicator');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly compact = window.matchMedia('(max-width: 1139px)');
  /** Change quand la place des liens peut avoir bougé. */
  private readonly layout = signal(0);
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const observer = new IntersectionObserver(
        (entries) =>
          entries.forEach(({ target, isIntersecting }) => {
            if (isIntersecting) this.active.set(target.id);
            else this.active.update((id) => (id === target.id ? null : id));
          }),
        { rootMargin: '-45% 0px -54% 0px' },
      );
      NAV.forEach(({ id }) => {
        const section = document.getElementById(id);
        if (section) observer.observe(section);
      });
      const place = () => this.layout.update((count) => count + 1);
      window.addEventListener('resize', place);
      void document.fonts.ready.then(place);
      destroyRef.onDestroy(() => {
        observer.disconnect();
        window.removeEventListener('resize', place);
        clearTimeout(this.timer);
      });
    });
    afterRenderEffect(() => {
      this.layout();
      this.placeIndicator(this.active());
    });
  }

  protected toggleGroup(event: MouseEvent, id: string): void {
    // À la souris, le survol a déjà ouvert le panneau : le clic ne doit pas le refermer aussitôt.
    const openedByHover = event.detail > 0 && !this.compact.matches && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    this.openGroup.update((current) => (openedByHover || current !== id ? id : null));
  }

  protected hover({ pointerType }: PointerEvent, id: string): void {
    clearTimeout(this.timer);
    if (pointerType === 'mouse' && !this.compact.matches) this.openGroup.set(id);
  }

  protected leave({ pointerType }: PointerEvent): void {
    if (pointerType === 'mouse' && !this.compact.matches) this.timer = setTimeout(() => this.openGroup.set(null), CLOSE_DELAY);
  }

  protected blur({ currentTarget, relatedTarget }: FocusEvent): void {
    if (!this.compact.matches && !(currentTarget as HTMLElement).contains(relatedTarget as Node | null)) this.openGroup.set(null);
  }

  protected closeGroup(event: Event, id: string, button: HTMLButtonElement): void {
    if (this.openGroup() !== id) return;
    event.stopPropagation(); // Ferme le sous-menu avant le menu mobile.
    this.openGroup.set(null);
    button.focus();
  }

  protected closeAll(): void {
    this.isMenuOpen.set(false);
    this.openGroup.set(null);
  }

  protected closeOutside({ target }: Event): void {
    if (!this.host.contains(target as Node)) this.closeAll();
  }

  protected closeMenu(): void {
    if (!this.isMenuOpen()) return;
    this.isMenuOpen.set(false);
    this.toggle().nativeElement.focus();
  }

  private placeIndicator(id: string | null): void {
    const indicator = this.indicator().nativeElement;
    const link = this.nav().nativeElement.querySelector(`[data-section="${id}"]`);
    indicator.classList.toggle('is-visible', Boolean(link));
    if (!link) return;
    const box = link.getBoundingClientRect();
    const origin = indicator.offsetParent?.getBoundingClientRect().left ?? 0;
    indicator.style.width = `${box.width}px`;
    indicator.style.transform = `translateX(${box.left - origin}px)`;
  }
}
