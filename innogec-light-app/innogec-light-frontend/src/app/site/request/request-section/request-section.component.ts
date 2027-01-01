import { Component, DestroyRef, ElementRef, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';

import { DEMO_WORDS } from '../../../core/catalog';
import { describe, logoOf } from '../../../core/describe';
import { errorMessage } from '../../../core/error-message';
import { Profile, RequestForm } from '../../../core/models';
import { OfferStore } from '../../../core/offer.store';
import * as rules from '../../../core/rules';
import { RequestService } from '../../../core/services/request.service';
import { SessionStore } from '../../../core/session.store';
import { focusFirstError, reveal } from '../../../shared/forms';
import { IconComponent } from '../../../shared/icon/icon.component';
import { InstanceSettings } from '../../instance-preview/instance-preview.component';
import { CustomizationStepComponent } from '../customization-step/customization-step.component';
import { FinalStepComponent } from '../final-step/final-step.component';
import { LogoStore } from '../logo.store';
import { OfferCardComponent } from '../offer-card/offer-card.component';
import { OrganizationStepComponent } from '../organization-step/organization-step.component';
import { RequestDoneComponent, RequestResult } from '../request-done/request-done.component';
import { createRequestForm } from '../request-form';
import { RequestPreviewComponent } from '../request-preview/request-preview.component';
import { RequestProgressComponent } from '../request-progress/request-progress.component';
import { RequestReviewComponent } from '../request-review/request-review.component';
import { saveOrderForReturn, takeSavedOrder } from '../saved-order';
import { SubscriptionStepComponent } from '../subscription-step/subscription-step.component';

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
  imports: [
    CustomizationStepComponent,
    FinalStepComponent,
    IconComponent,
    OfferCardComponent,
    OrganizationStepComponent,
    ReactiveFormsModule,
    RequestDoneComponent,
    RequestPreviewComponent,
    RequestProgressComponent,
    RequestReviewComponent,
    SubscriptionStepComponent,
  ],
  templateUrl: './request-section.component.html',
  styleUrl: './request-section.component.css',
  providers: [LogoStore],
})
export class RequestSectionComponent {
  /** Référence du brouillon à reprendre, lue dans l'adresse. */
  readonly draft = input<string>();
  /** Retour de Google : la demande en cours est à reprendre. */
  readonly resume = input<string>();

  protected readonly offer = inject(OfferStore);
  protected readonly session = inject(SessionStore);
  protected readonly labels = LABELS;
  protected readonly last = LAST;

  protected readonly form = createRequestForm(inject(NonNullableFormBuilder));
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
  protected readonly done = signal<RequestResult | null>(null);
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
  protected readonly consentError = computed(() => {
    this.events();
    const { touched, errors } = this.form.controls.consent;
    return touched ? ((errors?.['message'] as string | undefined) ?? '') : '';
  });
  protected readonly sections = computed(() => describe(this.readForm(), this.offer.volumes(), this.offer.plan(), this.logo.name()));
  protected readonly settings = computed((): InstanceSettings => ({ ...this.values(), name: this.values().instanceName.trim(), logoUrl: this.logo.url() }));
  protected readonly newProfile = computed((): Profile => {
    const { fullName, organization, email, phone, address, country } = this.values();
    return { fullName, organization, contactEmail: email, phone, address, country };
  });
  protected readonly isCompact = signal(false);

  protected readonly logo = inject(LogoStore);
  private draftReference: string | null = null;
  private suggestion = '';
  private readonly review = viewChild(RequestReviewComponent);
  private readonly progress = viewChild.required<unknown, ElementRef<HTMLElement>>('progress', { read: ElementRef });
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly requestService = inject(RequestService);

  constructor() {
    this.prefill();
    this.suggestSubdomain();
    this.followScreenSize();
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
    if (invalid === -1) this.openReview();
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
      if (!(await this.review()?.connect())) return;
      if (!this.session.isCustomer()) return; // Un compte d'administration ne peut pas commander : la page l'explique.
      const order = { ...this.offer.volumes(), form: this.readForm(), consent: this.form.controls.consent.value, keepLogo: this.logo.isSaved(), submit };
      const { reference, awaitingEmail } = await this.requestService.save(this.draftReference, order, this.logo.file());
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

  protected saveForReturn(): void {
    saveOrderForReturn({ ...this.offer.volumes(), form: this.readForm() });
  }

  private openReview(): void {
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
    this.logo.remove();
    this.draftReference = null;
    this.suggestion = '';
    this.notice.set('');
    this.logo.isLost.set(false);
    this.isReviewing.set(false);
    this.step.set(0);
    this.furthest.set(0);
    this.prefill();
  }

  private async openDraft(reference: string): Promise<void> {
    if (!this.session.isCustomer() || this.draftReference === reference) return;
    try {
      const draft = await this.requestService.get(reference);
      if (draft.status !== 'DRAFT') return;
      this.reset();
      this.done.set(null);
      this.draftReference = reference;
      this.offer.setVolumes({ trials: draft.trials, users: draft.users });
      this.fill(draft.form);
      this.notice.set(`Vous modifiez le brouillon ${reference}. Votre accord est à redonner.`);
      const logo = logoOf(draft);
      if (logo) await this.logo.open(logo);
    } catch (error) {
      this.notice.set(errorMessage(error));
    }
  }

  /** Retour de Google. L'accord a été donné avant de partir, mais pas le logo, qui ne peut pas être gardé. */
  private resumeOrder(): void {
    const order = takeSavedOrder();
    if (!order) return;
    this.offer.setVolumes({ trials: order.trials, users: order.users });
    this.fill(order.form);
    this.form.controls.consent.setValue(true);
    this.logo.isLost.set(true);
    this.openReview();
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
