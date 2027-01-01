import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, ElementRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { Api } from '../../core/api';
import { errorMessage } from '../../core/auth';
import { BEHAVIORS, DATE_FORMATS, DEMO_WORDS, INSTANCE_COLORS, LANGUAGES, PRE_BILLING, STRUCTURE_TYPES } from '../../core/catalog';
import { ConfigStore } from '../../core/config.store';
import { describe, logoOf } from '../../core/describe';
import { plural, today } from '../../core/format';
import { Profile, RequestForm, SubscriptionRequest } from '../../core/models';
import { OfferStore } from '../../core/offer.store';
import { optionNote, priceLabel, volumesLabel } from '../../core/plans';
import * as rules from '../../core/rules';
import { SessionStore } from '../../core/session.store';
import { Field } from '../../shared/field';
import { focusFirstError, reveal } from '../../shared/forms';
import { Icon } from '../../shared/icon';
import { Replay } from '../../shared/motion';
import { SummaryList } from '../../shared/summary-list';
import { InstancePreview, InstanceSettings } from '../instance-preview';
import { VolumeInput } from '../volume-input';
import { AccountStep } from './account-step';
import { LogoField } from './logo-field';
import { saveOrderForReturn, takeSavedOrder } from './saved-order';

const STEPS = ['Organisation', 'Abonnement', 'Personnalisation', 'Finalisation'];
const LABELS = [...STEPS, 'Récapitulatif', 'Envoi'];
const REVIEW = STEPS.length;
const LAST = STEPS.length - 1;

const DONE = {
  submitted: {
    title: 'Votre demande est envoyée',
    text: 'Notre équipe l’examine, puis vous donne les instructions de paiement dans votre espace client.',
  },
  awaitingEmail: {
    title: 'Confirmez votre adresse e-mail',
    text: 'Votre demande est enregistrée. Ouvrez le lien que nous venons de vous envoyer par e-mail : elle part alors à notre équipe.',
  },
  draft: {
    title: 'Votre brouillon est enregistré',
    text: 'Retrouvez-le dans votre espace client pour le compléter et l’envoyer.',
  },
};

/** Demande d'abonnement : quatre étapes, récapitulatif, puis envoi ou brouillon. */
@Component({
  selector: 'section[appRequestSection]',
  imports: [AccountStep, Field, Icon, InstancePreview, LogoField, NgTemplateOutlet, ReactiveFormsModule, Replay, RouterLink, SummaryList, VolumeInput],
  template: `
    <div class="container">
      <ol #progress class="form-progress" aria-label="Étapes de la demande" [style.--progress]="position() / (labels.length - 1)">
        @for (label of labels; track label) {
          <li [class.is-done]="$index < position() || done()" [class.is-current]="$index === position() && !done()" [attr.aria-current]="$index === position() ? 'step' : null">
            <button class="form-progress__button" type="button" [disabled]="done() || $index > furthest()" (click)="open($index)">
              <span class="form-progress__mark" aria-hidden="true"></span><span>{{ label }}</span>
            </button>
          </li>
        }
      </ol>

      @if (done(); as done) {
        <div class="request-success">
          <span class="confirm-mark" aria-hidden="true"><app-icon name="check" /></span>
          <h2 tabindex="-1">{{ done.title }}</h2>
          <p class="done-reference">Référence <strong id="done-reference">{{ done.reference }}</strong></p>
          <p>{{ done.text }}</p>
          <div class="actions done-actions">
            <a class="button button--primary" [routerLink]="['/espace/demandes', done.reference]">Accéder à mon espace client</a>
            <button class="button button--outline" type="button" (click)="restart()">Faire une autre demande</button>
          </div>
        </div>
      } @else if (isReviewing()) {
        <div class="request-review">
          <h2 tabindex="-1">Vérifiez votre demande</h2>
          <div class="recap">
            @for (section of sections(); track section.title) {
              <section class="panel">
                <h3>{{ section.title }}</h3>
                <app-summary-list [rows]="section.rows" />
              </section>
            }
          </div>
          <div class="panel">
            @if (session.account()?.role === 'ADMIN') {
              <p class="notice">Vous êtes connecté avec un compte d’administration. Utilisez un compte client pour envoyer une demande.</p>
            } @else {
              @if (!session.account()) {
                <app-account-step next="/?reprendre=1#demande" [profile]="newProfile()" (leaving)="saveForReturn()" />
              }
              @if (isLogoLost()) {
                <p class="notice">Si vous aviez choisi un logo, ajoutez-le à nouveau à l’étape Personnalisation.</p>
              }
            }
            <div class="submit">
              @if (session.account()?.role !== 'ADMIN') {
                <button class="button button--primary" type="button" [disabled]="isBusy()" (click)="save(true)">Confirmer et envoyer</button>
              }
              <button class="button button--outline" type="button" (click)="open(0)">Modifier la configuration</button>
              @if (session.account()?.role !== 'ADMIN') {
                <button class="link-button" type="button" [disabled]="isBusy()" (click)="save(false)">Enregistrer comme brouillon</button>
              }
              <p class="form-status" role="alert">{{ status() }}</p>
            </div>
          </div>
        </div>
      }

      <div class="request" [hidden]="isReviewing() || done()">
        <div class="request__head">
          <h2>Votre demande</h2>
          <p class="section__lead">Décrivez l’instance souhaitée. Vous relisez tout avant d’envoyer.</p>
          @if (notice()) {
            <p class="notice" role="status">{{ notice() }}</p>
          }
        </div>

        <form class="request__form" novalidate [formGroup]="form" [attr.data-direction]="direction()" (ngSubmit)="next()">
          <p class="required-note">Les champs marqués <span class="required">*</span> sont obligatoires.</p>

          <section class="form-step" aria-labelledby="step-title-1" [hidden]="step() !== 0">
            <h3 class="form-step__title" id="step-title-1" tabindex="-1">Votre organisation et votre contact</h3>
            <fieldset class="panel">
              <legend>Votre organisation</legend>
              <div class="fields">
                <app-field fieldId="organization" label="Nom de l’organisation" autocomplete="organization" [maxlength]="160" [required]="true" [control]="form.controls.organization" />
                <app-field fieldId="structureType" label="Type de structure" type="select" [options]="structureTypes" [control]="form.controls.structureType" />
                <app-field fieldId="country" label="Pays" autocomplete="country-name" [maxlength]="100" [required]="true" [control]="form.controls.country" />
                <app-field fieldId="address" label="Adresse" autocomplete="street-address" [maxlength]="300" [control]="form.controls.address" />
              </div>
            </fieldset>
            <fieldset class="panel">
              <legend>Votre contact</legend>
              <div class="fields">
                <app-field fieldId="fullName" label="Nom complet" autocomplete="name" [maxlength]="160" [required]="true" [control]="form.controls.fullName" />
                <app-field fieldId="email" label="E-mail professionnel" type="email" autocomplete="email" [required]="true" [control]="form.controls.email" />
                <app-field fieldId="phone" label="Téléphone" type="tel" autocomplete="tel" [maxlength]="40" [control]="form.controls.phone" />
              </div>
            </fieldset>
          </section>

          <section class="form-step" aria-labelledby="step-title-2" [hidden]="step() !== 1">
            <h3 class="form-step__title" id="step-title-2" tabindex="-1">Votre abonnement et votre instance</h3>
            <fieldset class="panel">
              <legend>Votre abonnement</legend>
              <div class="fields">
                <div class="field">
                  <label for="request-trials">Essais cliniques</label>
                  <input id="request-trials" type="number" appVolume="trials" />
                </div>
                <div class="field">
                  <label for="request-users">Utilisateurs</label>
                  <input id="request-users" type="number" appVolume="users" />
                </div>
              </div>
              <p class="request-plan" role="status" [appReplay]="offer.plan().id">Plan {{ offer.plan().name }}. {{ offer.reason() }}</p>
            </fieldset>
            <fieldset class="panel">
              <legend>Instance</legend>
              <div class="fields">
                <app-field fieldId="instanceName" label="Nom de l’instance" placeholder="CHU Exemple" [maxlength]="80" [required]="true" [control]="form.controls.instanceName" />
                <app-field
                  fieldId="subdomain"
                  label="Sous-domaine souhaité"
                  placeholder="chu-exemple"
                  hint="Minuscules, chiffres et tirets. Disponibilité à confirmer."
                  [required]="true"
                  [control]="form.controls.subdomain"
                />
                <app-field fieldId="language" label="Langue" type="select" [options]="languages" [control]="form.controls.language" />
                <app-field fieldId="startDate" label="Date de mise en service souhaitée" type="date" [min]="today" [control]="form.controls.startDate" />
              </div>
            </fieldset>
          </section>

          <section class="form-step" aria-labelledby="step-title-3" [hidden]="step() !== 2">
            <h3 class="form-step__title" id="step-title-3" tabindex="-1">Vos mots, vos options, votre affichage</h3>
            <fieldset class="panel">
              <legend>Wording</legend>
              <p class="panel__intro">Remplacez nos termes par les vôtres. Laissez vide pour garder le terme d’origine.</p>
              <div class="fields fields--three">
                <app-field fieldId="trialLabel" label="Libellé « Essai »" placeholder="Étude, Protocole..." [maxlength]="30" [control]="form.controls.trialLabel" />
                <app-field fieldId="patientLabel" label="Libellé « Patient »" placeholder="Participant, Sujet..." [maxlength]="30" [control]="form.controls.patientLabel" />
                <app-field fieldId="visitLabel" label="Libellé « Visite »" placeholder="Consultation..." [maxlength]="30" [control]="form.controls.visitLabel" />
              </div>
            </fieldset>
            <fieldset class="panel">
              <legend>Comportement</legend>
              <div class="checks">
                @for (option of behaviors; track option.id) {
                  <ng-container *ngTemplateOutlet="check; context: { $implicit: option }" />
                }
              </div>
            </fieldset>
            <fieldset class="panel">
              <legend>Préfacturation</legend>
              <p class="panel__intro">Les modalités et le tarif de cette option restent à confirmer avec un commercial.</p>
              <div class="checks"><ng-container *ngTemplateOutlet="check; context: { $implicit: preBilling }" /></div>
              @if (values().preBilling) {
                <div id="pre-billing-needs">
                  <app-field fieldId="preBillingNeeds" label="Vos besoins" type="textarea" [maxlength]="4000" [control]="form.controls.preBillingNeeds" />
                </div>
              }
            </fieldset>
            <fieldset class="panel">
              <legend>Affichage</legend>
              <div class="fields">
                <div class="field">
                  <label for="color">Couleur principale</label>
                  <div class="color">
                    <input id="color" type="color" formControlName="color" />
                    <output id="color-value" for="color">{{ values().color.toUpperCase() }}</output>
                  </div>
                </div>
                <app-field fieldId="dateFormat" label="Format de date" type="select" [options]="dateFormats" [control]="form.controls.dateFormat" />
                <app-logo-field [(file)]="logoFile" [name]="logoName()" [url]="logoUrl()" (removed)="removeLogo()" />
              </div>
            </fieldset>
            @if (isCompact()) {
              <ng-container *ngTemplateOutlet="preview" />
            }
          </section>

          <section class="form-step" aria-labelledby="step-title-4" [hidden]="step() !== 3">
            <h3 class="form-step__title" id="step-title-4" tabindex="-1">Un dernier mot avant de relire</h3>
            <fieldset class="panel">
              <legend>Informations complémentaires</legend>
              <app-field fieldId="message" label="Besoins particuliers ou commentaire" type="textarea" [rows]="4" [maxlength]="4000" [control]="form.controls.message" />
              <div class="field">
                <label class="check" for="consent">
                  <input id="consent" type="checkbox" required aria-describedby="consent-error" formControlName="consent" [attr.aria-invalid]="consentError() ? 'true' : null" />
                  <span>J’accepte que ces informations soient utilisées pour traiter ma demande. <span class="required" aria-hidden="true">*</span></span>
                </label>
                <p class="error" id="consent-error">{{ consentError() }}</p>
              </div>
            </fieldset>
          </section>

          <div class="submit">
            @if (step() > 0) {
              <button class="button button--outline" type="button" (click)="show(step() - 1)">Précédent</button>
            }
            <button class="button button--primary" type="submit">
              @if (step() < last) {
                Continuer <app-icon name="chevron" />
              } @else {
                Relire ma demande
              }
            </button>
            <p class="form-status" role="alert">{{ status() }}</p>
          </div>
        </form>

        <aside class="request__aside" aria-label="Récapitulatif de l’offre">
          <div class="offer-card">
            <p class="offer-card__label">Offre simulée</p>
            <p class="offer-card__plan">{{ offer.plan().name }}</p>
            <p>{{ offerDetails() }}</p>
            <a routerLink="/" fragment="simulateur">Modifier la simulation</a>
            <div class="progress">
              <div class="progress__people" aria-hidden="true">
                @for (isFilled of required(); track $index) {
                  <span class="person" [class.is-lit]="isFilled"></span>
                }
              </div>
              <p>{{ progressText() }}</p>
            </div>
          </div>
          @if (!isCompact()) {
            <ng-container *ngTemplateOutlet="preview" />
          }
        </aside>
      </div>
    </div>

    <ng-template #check let-option>
      <label class="check">
        <input type="checkbox" [id]="option.id" [formControl]="form.controls[toOptionId(option.id)]" [attr.aria-describedby]="option.id + '-note'" />
        <span>
          <span>{{ option.label }}</span>
          <small [id]="option.id + '-note'">{{ note(plans(), option, offer.plan()) }}</small>
        </span>
      </label>
    </ng-template>

    <ng-template #preview>
      <div class="preview-panel">
        <h3>Aperçu de votre instance</h3>
        <app-instance-preview aria-label="Aperçu illustratif de l’instance selon vos réglages" [settings]="settings()" />
        <p class="help">Illustration avec données fictives. Vos préférences seront étudiées par notre équipe, elles ne créent pas d’instance.</p>
      </div>
    </ng-template>
  `,
})
export class RequestSection {
  /** Référence du brouillon à reprendre, lue dans l'adresse. */
  readonly draft = input<string>();
  /** Retour de Google : la demande en cours est à reprendre. */
  readonly resume = input<string>();

  protected readonly offer = inject(OfferStore);
  protected readonly session = inject(SessionStore);
  protected readonly plans = inject(ConfigStore).plans;
  protected readonly labels = LABELS;
  protected readonly last = LAST;
  protected readonly today = today();
  protected readonly structureTypes = STRUCTURE_TYPES;
  protected readonly languages = LANGUAGES;
  protected readonly dateFormats = DATE_FORMATS;
  protected readonly behaviors = BEHAVIORS;
  protected readonly preBilling = PRE_BILLING;
  protected readonly note = optionNote;
  protected readonly toOptionId = (id: string) => id as 'mandatoryCriteria' | 'visitAlerts' | 'preBilling';

  protected readonly form = inject(NonNullableFormBuilder).group({
    organization: ['', rules.required('Indiquez le nom de votre organisation.')],
    structureType: STRUCTURE_TYPES[0],
    country: ['', rules.required('Indiquez votre pays.')],
    address: '',
    fullName: ['', rules.required('Indiquez votre nom complet.')],
    email: ['', rules.email],
    phone: ['', rules.phone],
    instanceName: ['', rules.required('Donnez un nom à l’instance.')],
    subdomain: ['', rules.subdomain],
    language: LANGUAGES[0].value,
    startDate: ['', rules.notPast],
    trialLabel: '',
    patientLabel: '',
    visitLabel: '',
    mandatoryCriteria: false,
    visitAlerts: false,
    preBilling: false,
    preBillingNeeds: '',
    color: INSTANCE_COLORS[0].value,
    dateFormat: DATE_FORMATS[0],
    message: '',
    consent: [false, rules.accepted('Votre accord est nécessaire pour traiter la demande.')],
  });
  private readonly stepControls: AbstractControl[][] = (() => {
    const c = this.form.controls;
    return [[c.organization, c.country, c.fullName, c.email, c.phone], [c.instanceName, c.subdomain, c.startDate], [], [c.consent]];
  })();
  private readonly events = toSignal(this.form.events);
  protected readonly values = computed(() => {
    this.events();
    return this.form.getRawValue();
  });

  /* ---------- Étapes ---------- */

  protected readonly step = signal(0);
  protected readonly furthest = signal(0);
  protected readonly direction = signal<'forward' | 'back'>('forward');
  protected readonly isReviewing = signal(false);
  protected readonly done = signal<{ reference: string; title: string; text: string } | null>(null);
  protected readonly position = computed(() => (this.done() ? LABELS.length - 1 : this.isReviewing() ? REVIEW : this.step()));
  protected readonly status = signal('');
  protected readonly notice = signal('');
  protected readonly isBusy = signal(false);

  /* ---------- Affichage ---------- */

  protected readonly required = computed(() => {
    this.events();
    const c = this.form.controls;
    return [c.organization, c.country, c.fullName, c.email, c.instanceName, c.subdomain, c.consent].map(({ valid }) => valid);
  });
  protected readonly progressText = computed(() => {
    const count = this.required().filter(Boolean).length;
    return `${plural(count, 'champ')} obligatoire${count > 1 ? 's' : ''} sur ${this.required().length}`;
  });
  protected readonly consentError = computed(() => {
    this.events();
    const { touched, errors } = this.form.controls.consent;
    return touched ? ((errors?.['message'] as string | undefined) ?? '') : '';
  });
  protected readonly offerDetails = computed(() => `${volumesLabel(this.offer.volumes())} · ${priceLabel(this.offer.plan())}`);
  protected readonly sections = computed(() => describe(this.readForm(), this.offer.volumes(), this.offer.plan(), this.logoName()));
  protected readonly settings = computed((): InstanceSettings => ({ ...this.values(), name: this.values().instanceName.trim(), logoUrl: this.logoUrl() }));
  protected readonly newProfile = computed((): Profile => {
    const { fullName, organization, email, phone, address, country } = this.values();
    return { fullName, organization, contactEmail: email, phone, address, country };
  });
  protected readonly isCompact = signal(false);

  /* ---------- Logo ---------- */

  protected readonly logoFile = signal<File | null>(null);
  /** Logo déjà enregistré avec le brouillon. */
  private readonly savedLogo = signal<{ name: string; url: string } | null>(null);
  protected readonly isLogoLost = signal(false);
  protected readonly logoName = computed(() => this.logoFile()?.name ?? this.savedLogo()?.name ?? '');
  private readonly fileUrl = signal('');
  protected readonly logoUrl = computed(() => (this.logoFile() ? this.fileUrl() : (this.savedLogo()?.url ?? '')));

  private draftReference: string | null = null;
  private suggestion = '';
  private readonly accountStep = viewChild(AccountStep);
  private readonly progress = viewChild.required<ElementRef<HTMLElement>>('progress');
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly api = inject(Api);

  constructor() {
    this.prefill();
    this.suggestSubdomain();
    this.followScreenSize();
    effect((onCleanup) => {
      const file = this.logoFile();
      const url = file ? URL.createObjectURL(file) : '';
      this.fileUrl.set(url);
      onCleanup(() => URL.revokeObjectURL(url));
    });
    effect((onCleanup) => {
      const url = this.savedLogo()?.url;
      onCleanup(() => url && URL.revokeObjectURL(url));
    });
    effect(() => {
      const look = this.offer.look();
      if (!look) return;
      untracked(() => this.applyLook(look));
    });
    effect(() => {
      const reference = this.draft();
      if (reference) untracked(() => void this.openDraft(reference));
    });
    effect(() => {
      if (this.resume()) untracked(() => this.resumeOrder());
    });
  }

  /** Étape suivante, ou récapitulatif après la dernière. Aussi appelé par la touche Entrée. */
  protected next(): void {
    this.open(this.step() === LAST ? REVIEW : this.step() + 1);
  }

  /** Ouvre une étape. Pour avancer, l'étape en cours doit être correcte. */
  protected open(index: number): void {
    if (this.isReviewing() || index < this.step()) {
      if (index < REVIEW) this.show(index);
      return;
    }
    if (index === this.step() || !this.check(this.step())) return;
    if (index < REVIEW) {
      this.show(index);
      return;
    }
    // Avant le récapitulatif, on revient à la première étape incomplète.
    const invalid = this.stepControls.findIndex((controls) => controls.some((control) => control.invalid));
    if (invalid === -1) this.review();
    else {
      this.show(invalid);
      this.check(invalid);
    }
  }

  protected show(index: number): void {
    this.direction.set(index < this.step() ? 'back' : 'forward');
    this.isReviewing.set(false);
    this.step.set(index);
    this.furthest.update((furthest) => Math.max(furthest, index));
    this.status.set('');
    // Sur petit écran, l'offre s'affiche entre la barre d'avancement et le formulaire : on va droit à l'étape.
    this.focus(`#step-title-${index + 1}`, this.isCompact() ? `#step-title-${index + 1}` : undefined);
  }

  protected async save(submit: boolean): Promise<void> {
    if (this.isBusy()) return;
    this.status.set('');
    this.isBusy.set(true);
    try {
      if (!this.session.account() && !(await this.accountStep()?.connect())) return;
      if (!this.session.isCustomer()) return; // Un compte d'administration ne peut pas commander : la page l'explique.
      const order = { ...this.offer.volumes(), form: this.readForm(), consent: this.form.controls.consent.value, keepLogo: this.savedLogo() !== null, submit };
      const { reference, awaitingEmail } = await this.api.saveOrder(this.draftReference, order, this.logoFile());
      this.reset();
      this.done.set({ reference, ...DONE[awaitingEmail ? 'awaitingEmail' : submit ? 'submitted' : 'draft'] });
      this.focus('.request-success h2', '.form-progress');
    } catch (error) {
      this.status.set(errorMessage(error));
    } finally {
      this.isBusy.set(false);
    }
  }

  protected restart(): void {
    this.done.set(null);
    this.show(0);
  }

  protected removeLogo(): void {
    this.logoFile.set(null);
    this.savedLogo.set(null);
  }

  protected saveForReturn(): void {
    saveOrderForReturn({ ...this.offer.volumes(), form: this.readForm() });
  }

  private review(): void {
    this.furthest.set(LAST);
    this.status.set('');
    this.isReviewing.set(true);
    this.focus('.request-review h2', '.form-progress');
  }

  private check(index: number): boolean {
    this.status.set(reveal(this.stepControls[index]));
    if (!this.status()) return true;
    focusFirstError(this.element);
    return false;
  }

  private readForm(): RequestForm {
    const { consent: _consent, startDate, ...form } = this.values();
    return { ...form, startDate: startDate || null };
  }

  private fill({ startDate, ...form }: RequestForm): void {
    this.form.patchValue({ ...form, startDate: startDate ?? '' });
  }

  /** Un client connecté retrouve ses coordonnées. */
  private prefill(): void {
    const account = this.session.account();
    if (account?.role !== 'CUSTOMER') return;
    const { contactEmail, ...profile } = account.profile;
    this.form.patchValue({ ...profile, email: contactEmail });
  }

  private reset(): void {
    this.form.reset();
    this.removeLogo();
    this.draftReference = null;
    this.suggestion = '';
    this.notice.set('');
    this.isLogoLost.set(false);
    this.isReviewing.set(false);
    this.step.set(0);
    this.furthest.set(0);
    this.prefill();
  }

  private async openDraft(reference: string): Promise<void> {
    if (!this.session.isCustomer() || this.draftReference === reference) return;
    try {
      const draft = await this.api.request(reference);
      if (draft.status !== 'DRAFT') return;
      this.reset();
      this.done.set(null);
      this.draftReference = reference;
      this.offer.setVolumes({ trials: draft.trials, users: draft.users });
      this.fill(draft.form);
      this.notice.set(`Vous modifiez le brouillon ${reference}. Votre accord est à redonner.`);
      await this.openLogo(draft);
    } catch (error) {
      this.notice.set(errorMessage(error));
    }
  }

  private async openLogo(draft: SubscriptionRequest): Promise<void> {
    const logo = logoOf(draft);
    if (!logo) return;
    const url = URL.createObjectURL(await this.api.file(logo));
    this.savedLogo.set({ name: logo.name, url });
  }

  /** Retour de Google. L'accord a été donné avant de partir, mais pas le logo, qui ne peut pas être gardé. */
  private resumeOrder(): void {
    const order = takeSavedOrder();
    if (!order) return;
    this.offer.setVolumes({ trials: order.trials, users: order.users });
    this.fill(order.form);
    this.form.controls.consent.setValue(true);
    this.isLogoLost.set(true);
    this.review();
  }

  private applyLook(look: Record<string, string>): void {
    DEMO_WORDS.forEach(({ field, options }) => this.form.controls[field].setValue(look[field] === options[0] ? '' : look[field]));
    this.form.controls.color.setValue(look['color']);
  }

  /** Le sous-domaine suit le nom de l'instance, tant que le visiteur ne l'a pas saisi lui-même. */
  private suggestSubdomain(): void {
    const { instanceName, subdomain } = this.form.controls;
    const subscription = instanceName.valueChanges.subscribe((name) => {
      if (subdomain.value !== this.suggestion) return;
      this.suggestion = rules.toSubdomain(name);
      subdomain.setValue(this.suggestion);
    });
    inject(DestroyRef).onDestroy(() => subscription.unsubscribe());
  }

  /** Sur petit écran, l'aperçu suit les réglages d'affichage au lieu de rester sur le côté. */
  private followScreenSize(): void {
    const query = window.matchMedia('(max-width: 1023px)');
    const update = () => this.isCompact.set(query.matches);
    query.addEventListener('change', update);
    inject(DestroyRef).onDestroy(() => query.removeEventListener('change', update));
    update();
  }

  /** Après la mise à jour de la page : remonte si besoin, puis place le lecteur d'écran sur le titre. */
  private focus(title: string, top?: string): void {
    setTimeout(() => {
      const target = top ? this.element.querySelector(top) : this.progress().nativeElement;
      if (target && target.getBoundingClientRect().top < 76) target.scrollIntoView();
      this.element.querySelector<HTMLElement>(title)?.focus({ preventScroll: true });
    });
  }
}
