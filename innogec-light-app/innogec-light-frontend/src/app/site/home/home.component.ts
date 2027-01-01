import { Component, ViewEncapsulation, input } from '@angular/core';

import { SkipLinkComponent } from '../../shared/skip-link/skip-link.component';
import { BenefitsComponent } from '../benefits/benefits.component';
import { ComparisonComponent } from '../comparison/comparison.component';
import { ContactComponent } from '../contact/contact.component';
import { FaqComponent } from '../faq/faq.component';
import { FeaturesComponent } from '../features/features.component';
import { HeroComponent } from '../hero/hero.component';
import { PlansComponent } from '../plans/plans.component';
import { RequestSectionComponent } from '../request/request-section/request-section.component';
import { SimulatorComponent } from '../simulator/simulator.component';
import { SiteFooterComponent } from '../site-footer/site-footer.component';
import { SiteHeaderComponent } from '../site-header/site-header.component';
import { SiteMotionDirective } from '../site-motion.directive';
import { StepsComponent } from '../steps/steps.component';
import { VocabularyComponent } from '../vocabulary/vocabulary.component';

/** Site public, sur une seule page. Les sections avec un comportement ont leur composant. */
@Component({
  selector: 'app-home',
  imports: [BenefitsComponent, ComparisonComponent, ContactComponent, FaqComponent, FeaturesComponent, HeroComponent, PlansComponent, RequestSectionComponent, SimulatorComponent, SiteFooterComponent, SiteHeaderComponent, SkipLinkComponent, StepsComponent, VocabularyComponent],
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../../../styles/site-base.css', '../../../styles/motion.css', '../../../styles/site.css', './home.component.css'],
  hostDirectives: [SiteMotionDirective],
  host: { style: 'display: contents' },
  templateUrl: './home.component.html',
})
export class HomeComponent {
  /** Brouillon à modifier, demandé par l'espace client. */
  readonly brouillon = input<string>();
  /** Retour de Google pendant une demande. */
  readonly reprendre = input<string>();
}
