import { DestroyRef, Directive, ElementRef, afterNextRender, inject } from '@angular/core';

import { canMove } from '../shared/motion';

const REVEALED = [
  '.section h2', '.section__lead', '.benefit', '.feature', '.plan', '.compare tbody tr', '.limits', '.demo__inner figure',
  '.simulator', '.faq__item', '.steps li', '.form-progress', '.request__aside', '.contact__form',
].join(',');

const MAX_TILT = 3; // Degrés

/** Mouvements liés au défilement et au pointeur. Le site reste complet sans eux. */
@Directive()
export class SiteMotionDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly controller = new AbortController();
  private readonly observers: IntersectionObserver[] = [];

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.controller.abort();
      this.observers.forEach((observer) => observer.disconnect());
    });
    afterNextRender(() => {
      this.followScroll();
      this.pauseOffscreen();
      if (canMove()) this.revealBlocks();
      if (canMove() && window.matchMedia('(hover: hover) and (pointer: fine)').matches) this.followPointer();
    });
  }

  private revealBlocks(): void {
    const nodes = this.host.querySelectorAll<HTMLElement>(REVEALED);
    const observer = this.observe(
      (node) => {
        observer.unobserve(node);
        node.classList.add('is-in');
        // La classe est retirée à la fin, pour rendre au bloc ses propres transitions de survol.
        const finish = (event: TransitionEvent) => {
          if (event.target !== node || event.propertyName !== 'opacity') return;
          node.removeEventListener('transitionend', finish);
          node.classList.remove('reveal', 'is-in');
          node.classList.add('has-entered');
        };
        node.addEventListener('transitionend', finish);
      },
      () => undefined,
      { rootMargin: '0px 0px -10% 0px' },
    );
    nodes.forEach((node) => {
      const siblings = [...(node.parentElement?.children ?? [])].filter(({ tagName }) => tagName === node.tagName);
      node.style.setProperty('--order', String(siblings.indexOf(node) % 4));
      node.classList.add('reveal');
      observer.observe(node);
    });
  }

  /** En-tête, profondeur du hero et étapes qui s'allument avec la lecture. */
  private followScroll(): void {
    const header = this.find('.header');
    const bar = this.find('.scroll-progress');
    const hero = this.find('.hero');
    const steps = this.find('.steps');
    const items = [...steps.children];

    const update = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = `scaleX(${scrollable > 0 ? window.scrollY / scrollable : 0})`;
      header.classList.toggle('is-scrolled', window.scrollY > 12);
      hero.style.setProperty('--scrolled', String(Math.min(window.scrollY / 480, 1)));

      const box = steps.getBoundingClientRect();
      const distance = window.innerHeight * 0.4 + box.height * 0.6;
      const progress = canMove() ? Math.min(Math.max((window.innerHeight * 0.85 - box.top) / distance, 0), 1) : 1;
      const reached = Math.round(progress * items.length);
      steps.style.setProperty('--reached', String(reached / items.length));
      steps.style.setProperty('--progress', String(reached ? (reached - 1) / (items.length - 1) : 0));
      items.forEach((item, index) => {
        item.classList.toggle('is-lit', index < reached);
        item.classList.toggle('is-current', index === reached - 1 && reached < items.length);
      });
    };
    let isScheduled = false;
    const schedule = () => {
      if (isScheduled) return;
      isScheduled = true;
      requestAnimationFrame(() => {
        isScheduled = false;
        update();
      });
    };
    const { signal } = this.controller;
    window.addEventListener('scroll', schedule, { passive: true, signal });
    window.addEventListener('resize', schedule, { signal });
    update();
  }

  /** Les décors animés s'arrêtent hors de l'écran. */
  private pauseOffscreen(): void {
    const observer = this.observe(
      (node) => node.classList.remove('is-offscreen'),
      (node) => node.classList.add('is-offscreen'),
    );
    this.host.querySelectorAll('[data-ambient]').forEach((node) => observer.observe(node));
  }

  /** Lumière et légère inclinaison des cartes, profondeur du hero. */
  private followPointer(): void {
    this.host.querySelectorAll<HTMLElement>('.plan, .benefit, .feature').forEach((card) => {
      const isTilting = card.matches('.plan');
      card.addEventListener('pointermove', (event) => {
        const box = card.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width;
        const y = (event.clientY - box.top) / box.height;
        card.style.setProperty('--pointer-x', `${x * 100}%`);
        card.style.setProperty('--pointer-y', `${y * 100}%`);
        if (!isTilting) return;
        card.style.setProperty('--tilt-x', `${(0.5 - y) * MAX_TILT * 2}deg`);
        card.style.setProperty('--tilt-y', `${(x - 0.5) * MAX_TILT * 2}deg`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.removeProperty('--tilt-x');
        card.style.removeProperty('--tilt-y');
      });
    });

    const hero = this.find('.hero');
    hero.addEventListener('pointermove', (event) => {
      const box = hero.getBoundingClientRect();
      hero.style.setProperty('--shift-x', String(((event.clientX - box.left) / box.width - 0.5) * 2));
      hero.style.setProperty('--shift-y', String(((event.clientY - box.top) / box.height - 0.5) * 2));
    });
    hero.addEventListener('pointerleave', () => {
      hero.style.setProperty('--shift-x', '0');
      hero.style.setProperty('--shift-y', '0');
    });
  }

  private observe(enter: (node: HTMLElement) => void, leave: (node: HTMLElement) => void, options?: IntersectionObserverInit): IntersectionObserver {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => (isIntersecting ? enter : leave)(target as HTMLElement));
    }, options);
    this.observers.push(observer);
    return observer;
  }

  private find(selector: string): HTMLElement {
    const node = this.host.querySelector<HTMLElement>(selector);
    if (!node) throw new Error(`Élément absent : ${selector}`);
    return node;
  }
}
