import { Injectable, computed, inject, signal } from '@angular/core';

import { CONTACT_TOPICS, PLAN_PRESENTATIONS, SIMULATOR, WordField } from './catalog';
import { ConfigStore } from './config.store';
import { Plan, Volumes } from './models';
import { explainPlan, recommendPlan } from './plans';

const KEY = 'innogec-light:volumes';

export type InstanceLook = Record<WordField, string> & { color: string };

/** Volumes choisis dans le simulateur, partagés avec les plans et la demande. Gardés le temps de la visite. */
@Injectable({ providedIn: 'root' })
export class OfferStore {
  private readonly plans = inject(ConfigStore).plans;
  private readonly saved = readSaved();

  readonly volumes = signal<Volumes>(this.saved ?? SIMULATOR.defaults);
  /** Faux tant que le visiteur n'a rien réglé : aucune carte n'est alors marquée. */
  readonly hasChosen = signal(this.saved !== null);
  readonly plan = computed(() => recommendPlan(this.plans(), this.volumes()));
  readonly reason = computed(() => explainPlan(this.plans(), this.volumes()));

  /** Sujet proposé dans le formulaire de contact. */
  readonly contactTopic = signal(CONTACT_TOPICS[0]);
  /** Termes et couleur repris de la démonstration de vocabulaire, à reporter dans la demande. */
  readonly look = signal<InstanceLook | null>(null);

  /** Ignore une saisie vide ou illisible, et ramène les autres dans les limites. */
  setVolume(name: keyof Volumes, text: string): void {
    const value = Math.round(Number(text));
    if (text === '' || !Number.isFinite(value)) return;
    this.setVolumes({ [name]: Math.min(Math.max(value, SIMULATOR.min), SIMULATOR.inputMax) });
  }

  setVolumes(volumes: Partial<Volumes>): void {
    this.volumes.update((current) => ({ ...current, ...volumes }));
    this.hasChosen.set(true);
    sessionStorage.setItem(KEY, JSON.stringify(this.volumes()));
  }

  /** Les volumes déjà simulés sont conservés s'ils correspondent à ce plan. */
  choose(plan: Plan): void {
    this.setVolumes(this.hasChosen() && this.plan().id === plan.id ? {} : (PLAN_PRESENTATIONS[plan.id]?.preset ?? {}));
  }
}

function readSaved(): Volumes | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Partial<Volumes> | null;
    return saved && Number.isInteger(saved.trials) && Number.isInteger(saved.users) ? (saved as Volumes) : null;
  } catch {
    return null;
  }
}
