import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, TestRequest, provideHttpClientTesting } from '@angular/common/http/testing';
import { Provider, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';

import { ConfigStore } from '../app/core/config.store';
import { Account, AppConfig } from '../app/core/models';
import { SessionStore } from '../app/core/session.store';
import { CONFIG } from './data';

interface Options {
  inputs?: Record<string, unknown>;
  config?: Partial<AppConfig>;
  /** Personne connectée. */
  account?: Account;
  /** Jeton placé après # dans l'adresse. */
  fragment?: string;
  providers?: Provider[];
  /** Réponses du serveur aux lectures faites à l'ouverture, par adresse. */
  answers?: Record<string, unknown>;
}

/** Un composant affiché, vu comme le ferait la personne qui l'utilise. */
export class Page<T> {
  readonly element: HTMLElement;

  constructor(
    private readonly fixture: ComponentFixture<T>,
    private readonly server: HttpTestingController,
  ) {
    this.element = fixture.nativeElement as HTMLElement;
  }

  get component(): T {
    return this.fixture.componentInstance;
  }

  get text(): string {
    return (this.element.textContent ?? '').replace(/\s+/g, ' ').trim();
  }

  find<E extends HTMLElement = HTMLElement>(selector: string): E {
    const node = this.element.querySelector<E>(selector);
    if (!node) throw new Error(`Élément absent : ${selector}`);
    return node;
  }

  all(selector: string): HTMLElement[] {
    return [...this.element.querySelectorAll<HTMLElement>(selector)];
  }

  has(selector: string): boolean {
    return this.element.querySelector(selector) !== null;
  }

  /** Bouton ou lien, d'après son texte. */
  button(label: string): HTMLElement {
    const node = this.all('button, a').find(({ textContent }) => textContent?.trim() === label);
    if (!node) throw new Error(`Bouton absent : ${label}`);
    return node;
  }

  async click(target: HTMLElement | string): Promise<void> {
    (typeof target === 'string' ? this.find(target) : target).click();
    await this.settle();
  }

  async type(selector: string, value: string): Promise<void> {
    const field = this.find<HTMLInputElement>(selector);
    field.value = value;
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new Event('change'));
    await this.settle();
  }

  async setInput(name: string, value: unknown): Promise<void> {
    this.fixture.componentRef.setInput(name, value);
    await this.settle();
  }

  /** Répond à l'appel attendu et renvoie la requête reçue. */
  async reply(method: string, url: string, body: unknown = null, status = 200): Promise<TestRequest> {
    const call = this.server.expectOne({ method, url });
    call.flush(body as object | null, { status, statusText: status < 400 ? 'OK' : 'Refused' });
    await this.settle();
    return call;
  }

  expectNoCall(url: string): void {
    this.server.expectNone(url);
  }

  /** Laisse passer les réponses du serveur et les effets, puis met la page à jour. */
  async settle(): Promise<void> {
    for (let turn = 0; turn < 2; turn++) {
      await new Promise((resolve) => setTimeout(resolve));
      this.fixture.detectChanges();
    }
  }
}

export async function open<T>(component: Type<T>, { inputs = {}, config = {}, account, fragment, providers = [], answers = {} }: Options = {}): Promise<Page<T>> {
  sessionStorage.clear();
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideHttpClient(),
      provideHttpClientTesting(),
      fragment === undefined ? [] : { provide: ActivatedRoute, useValue: { snapshot: { fragment } } },
      providers,
    ],
  });
  const server = TestBed.inject(HttpTestingController);
  const loading = [TestBed.inject(ConfigStore).load(), TestBed.inject(SessionStore).load()];
  server.expectOne('/api/config').flush({ ...CONFIG, ...config });
  server.expectOne('/api/auth/session').flush({ account: account ?? null, canRefresh: false });
  await Promise.all(loading);

  const fixture = TestBed.createComponent(component);
  Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
  fixture.detectChanges();
  const page = new Page(fixture, server);
  await page.settle();
  for (const [url, body] of Object.entries(answers)) await page.reply('GET', url, body);
  return page;
}
