import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ConfigStore } from '../../core/config.store';
import { plural } from '../../core/format';
import { isPricePending } from '../../core/plans';

interface Question {
  question: string;
  answer: string;
  link?: { text: string; fragment: string };
}

/** Questions fréquentes : une seule réponse ouverte à la fois. Les limites citées viennent des plans. */
@Component({
  selector: 'section[appFaq]',
  imports: [RouterLink],
  templateUrl: './faq.component.html',
  styleUrl: './faq.component.css',
})
export class FaqComponent {
  private readonly plans = inject(ConfigStore).plans;
  protected readonly opened = signal<number | null>(0);
  protected readonly questions = computed((): Question[] => [
    {
      question: 'Innogec Light est-il la même solution qu’Innogec ?',
      answer:
        'Oui. C’est la solution Innogec, avec les mêmes fonctionnalités, dans une offre plus simple et plus abordable. Les fonctions disponibles dépendent du plan choisi.',
    },
    { question: 'Quel plan choisir ?', answer: this.limits(), link: { text: 'Essayez le simulateur', fragment: 'simulateur' } },
    { question: 'Combien coûte l’abonnement ?', answer: this.prices() },
    {
      question: 'Comment se passe le paiement ?',
      answer:
        'Par virement. Notre équipe examine votre demande, puis les instructions et votre référence apparaissent dans votre espace client. Vous y déposez votre justificatif, que nous vérifions à la main.',
    },
    {
      question: 'En combien de temps mon instance est-elle prête ?',
      answer: 'En 24 heures, à titre indicatif, après validation de l’offre par un commercial.',
    },
    {
      question: 'Puis-je changer de plan plus tard ?',
      answer: 'Oui, quand votre activité grandit. Un commercial reprend votre offre avec vous.',
      link: { text: 'Écrivez-nous', fragment: 'contact' },
    },
  ]);

  private limits(): string {
    const sentences = this.plans().map(({ name, maxTrials, maxUsers }) =>
      maxTrials === null || maxUsers === null ? `Au-delà, c’est ${name}.` : `${name} va jusqu’à ${plural(maxTrials, 'essai')} et ${plural(maxUsers, 'utilisateur')}.`,
    );
    return ['Tout dépend de vos volumes.', ...sentences].join(' ');
  }

  private prices(): string {
    const quote = 'Le plan Entreprise est sur devis.';
    return this.plans().some(isPricePending)
      ? `Les tarifs restent à définir et seront publiés dans la grille des plans. ${quote}`
      : `Les tarifs mensuels sont affichés dans la grille des plans. ${quote}`;
  }
}
