import { Component, ViewEncapsulation, input } from '@angular/core';

import { Icon } from '../shared/icon';
import { SkipLink } from '../shared/skip-link';
import { Contact } from './contact';
import { Faq } from './faq';
import { Features } from './features';
import { Hero } from './hero';
import { Plans } from './plans';
import { RequestSection } from './request/request-section';
import { Simulator } from './simulator';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';
import { SiteMotion } from './site-motion';
import { Vocabulary } from './vocabulary';

/** Site public, sur une seule page. Les sections avec un comportement ont leur composant. */
@Component({
  selector: 'app-home',
  imports: [Contact, Faq, Features, Hero, Icon, Plans, RequestSection, Simulator, SiteFooter, SiteHeader, SkipLink, Vocabulary],
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../../styles/site-base.css', '../../styles/motion.css', '../../styles/site.css'],
  hostDirectives: [SiteMotion],
  host: { style: 'display: contents' },
  template: `
    <app-skip-link />
    <header class="header" appSiteHeader></header>
    <main id="contenu" tabindex="-1">
      <section class="hero" id="accueil" data-ambient appHero></section>
      <section class="section" id="avantages">
        <div class="container">
          <h2>Pourquoi Innogec Light</h2>
          <ul class="benefits">
            <li class="benefit benefit--large"><span class="benefit__icon"><app-icon name="clock" /></span><h3>Rapide</h3><p>Votre instance est lancée en 24&nbsp;heures*.</p><span class="benefit__figure" aria-hidden="true">24<small>h*</small></span></li>
            <li class="benefit"><span class="benefit__icon"><app-icon name="sliders" /></span><h3>Ajusté</h3><p>Une offre selon le nombre d’essais cliniques et d’utilisateurs.</p></li>
            <li class="benefit"><span class="benefit__icon"><app-icon name="type" /></span><h3>Configurable</h3><p>Modifiez le wording, le comportement et l’affichage de certains champs.</p></li>
            <li class="benefit"><span class="benefit__icon"><app-icon name="external" /></span><h3>SaaS</h3><p>Accessible depuis un navigateur, sans installation sur vos postes.</p></li>
            <li class="benefit"><span class="benefit__icon"><app-icon name="shield" /></span><h3>Données de santé</h3><p>Hébergement sur serveurs HDS (à confirmer pour l’offre Light).</p></li>
            <li class="benefit benefit--large benefit--growth"><span class="benefit__icon"><app-icon name="chart" /></span><h3>Évolutif</h3><p>Changez de plan quand votre activité grandit.</p><span class="growth" aria-hidden="true"><i></i><i></i><i></i></span></li>
          </ul>
        </div>
      </section>
      <section class="section section--tint demo" id="vocabulaire" appVocabulary></section>
      <section class="section" id="fonctionnalites" appFeatures></section>
      <section class="section section--soft" id="etapes">
        <div class="container">
          <h2>De la découverte au démarrage en 8 étapes</h2>
          <ol class="steps" id="steps">
            <li><h3>Découvrez</h3><p>Parcourez l’offre et ses limites.</p></li>
            <li><h3>Choisissez</h3><p>Trouvez le plan adapté à vos volumes.</p></li>
            <li><h3>Configurez</h3><p>Décrivez l’instance que vous souhaitez.</p></li>
            <li><h3>Envoyez</h3><p>Relisez, confirmez et recevez une référence.</p></li>
            <li><h3>Recevez les instructions</h3><p>Notre équipe vous indique comment payer.</p></li>
            <li><h3>Justifiez le paiement</h3><p>Ajoutez la preuve de votre virement.</p></li>
            <li><h3>Patientez</h3><p>Notre équipe vérifie votre paiement à la main.</p></li>
            <li><h3>Démarrez</h3><p>Vous recevez la confirmation et la suite.</p></li>
          </ol>
        </div>
      </section>
      <section class="section" id="tarifs" appPlans></section>
      <section class="section section--soft simulation" id="simulateur" appSimulator></section>
      <section class="section" id="offre">
        <div class="container offer">
                <div class="offer__intro">
                  <h2>La même solution Innogec, à la mesure des petites structures</h2>
                  <p>Innogec est la solution d’Innosoft pour gérer les essais cliniques. Innogec Light, c’est cette même solution et les mêmes fonctionnalités, dans une offre plus simple et plus abordable.</p>
                  <p>Elle s’adresse aux centres investigateurs, promoteurs, CRO et biotechs qui veulent un abonnement ajusté à leurs volumes.</p>
                  <p><a href="https://www.innosoft.fr/logiciel-sante-innogec/">Découvrir Innogec sur le site d’Innosoft</a></p>
                </div>
                <div class="table-wrap">
                  <table class="compare">
                    <caption class="visually-hidden">Comparaison entre Innogec Light et Innogec</caption>
                    <thead>
                      <tr><td></td><th scope="col">Innogec Light</th><th scope="col">Innogec</th></tr>
                    </thead>
                    <tbody>
                      <tr><th scope="row">Pour qui</th><td>Petites structures et équipes réduites</td><td>Hôpitaux, cliniques, centres de recherche et promoteurs</td></tr>
                      <tr><th scope="row">Solution</th><td>Innogec</td><td>Innogec</td></tr>
                      <tr><th scope="row">Fonctions</th><td>Les mêmes, réparties entre trois plans</td><td>L’ensemble de la plateforme</td></tr>
                      <tr><th scope="row">Budget</th><td>Plus accessible, selon vos volumes</td><td>Celui de la plateforme complète</td></tr>
                    </tbody>
                  </table>
                </div>
                <div class="limits panel">
                  <h3>Ce qu’il faut savoir avant de choisir</h3>
                  <ul>
                    <li>Chaque plan fixe un nombre maximal d’essais et d’utilisateurs.</li>
                    <li>Les statistiques et exports commencent au plan Pro.</li>
                    <li>La préfacturation et l’interfaçage DPI / e-CRF relèvent du plan Entreprise.</li>
                  </ul>
                </div>
              </div>
      </section>
      <section class="section" id="faq" appFaq></section>
      <section class="section section--soft" id="demande" appRequestSection [draft]="brouillon()" [resume]="reprendre()"></section>
      <section class="section" id="contact" appContact></section>
    </main>
    <footer class="footer" appSiteFooter></footer>
  `,
})
export class Home {
  /** Brouillon à modifier, demandé par l'espace client. */
  readonly brouillon = input<string>();
  /** Retour de Google pendant une demande. */
  readonly reprendre = input<string>();
}
