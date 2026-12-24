# Innogec Light

Site de présentation et de demande d'instance pour Innogec Light, version simplifiée et plus accessible d'Innogec.
HTML, CSS et JavaScript, sans dépendance ni étape de build.

## Trois propositions à comparer

Chaque dossier contient un site public, une console client et une console d'administration. Le parcours, les règles, les comptes et les données de démonstration sont identiques. Seule l'identité visuelle change.

| Proposition | Identité | Ouvrir |
| --- | --- | --- |
| [A, Innogec Light original](proposition-a-original-innogec-light/README.md) | Le site actuel, prune et jaune, complété par les consoles | `proposition-a-original-innogec-light/index.html` |
| [B, Green Innogec](proposition-b-green-innogec/README.md) | Verte, claire et aérée, autour du calendrier de visites | `proposition-b-green-innogec/index.html` |
| [C, Blue InnoSoft-inspired](proposition-c-blue-innosoft-inspired/README.md) | Bleue, structurée et dense, autour du planning des essais | `proposition-c-blue-innosoft-inspired/index.html` |

Pour les présenter, lancer un serveur à la racine :

```
python3 -m http.server 8000
```

Puis ouvrir <http://localhost:8000/propositions.html>. Cette page de choix sert à la présentation interne et aucune proposition n'y renvoie. Pour lancer une seule proposition :

```
cd proposition-a-original-innogec-light && python3 -m http.server 8001
cd proposition-b-green-innogec && python3 -m http.server 8002
cd proposition-c-blue-innosoft-inspired && python3 -m http.server 8003
```

| Compte de démonstration | E-mail | Mot de passe |
| --- | --- | --- |
| Client | `customer@demo-innogec.fr` | `Demo123!` |
| Administration | `admin@demo-innogec.fr` | `Admin123!` |

Le README de chaque proposition décrit le parcours complet et les limites du prototype. Tout est simulé dans le navigateur : aucun e-mail, paiement ou document n'est transmis, et rien n'est activé.

# Site d'origine

La suite décrit le site d'origine, à la racine du dépôt. Il est inchangé et reste indépendant des trois propositions.

## Lancer et déployer

Ouvrir `index.html` dans un navigateur, ou servir le dossier :

```
python3 -m http.server 8000
```

Pour déployer, copier les pages `.html`, `css/`, `js/` et `assets/` sur un serveur web. Ne pas publier `verification.html` : cette page de démonstration n'a aucune protection d'accès.

## Organisation

| Fichier | Rôle |
| --- | --- |
| `index.html` | Structure et textes |
| `suivi.html` | Suivi d'une demande par le client |
| `verification.html` | Vérification interne des paiements (démonstration) |
| `css/styles.css` | Styles, couleurs en variables en tête de fichier |
| `css/payment.css` | Styles du paiement, du suivi et de la vérification |
| `js/config.js` | Plans, limites, prix, valeurs du simulateur, options du formulaire |
| `js/hero.js` | Scène animée du hero : la lampe et la foule de participants |
| `js/motion.js` | Animations liées au défilement et au survol |
| `js/preview.js` | Aperçu illustratif d'une instance (données fictives) |
| `js/main.js` | Navigation, simulateur, formulaire et validation |
| `js/dom.js` | Utilitaires d'affichage partagés |
| `js/payment-config.js` | Moyens de paiement, coordonnées bancaires, fréquence, formats acceptés, statuts et textes |
| `js/payment-model.js` | Modèle d'une demande, changements de statut et stockage de démonstration |
| `js/payment-proof.js` | Dépôt et contrôle du justificatif |
| `js/payment.js` | Parcours de paiement du client |
| `js/tracking.js`, `js/review.js` | Pages de suivi et de vérification |
| `assets/logo.svg`, `assets/logo-inverse.svg` | Logo sur fond clair et sur fond foncé |
| `assets/fonts/` | Familjen Grotesk et Atkinson Hyperlegible Next, licence OFL |

## Identité visuelle

Innogec Light a sa propre identité, volontairement distincte de celle d'Innogec et d'Innosoft. L'idée vient du mot « light » : une lampe qui éclaire les participants d'un essai. Le logo reprend la lampe et son faisceau. Le prune représente l'ombre, le jaune la lumière, et tout ce qui est actif ou choisi s'éclaire.

Les animations s'arrêtent si le système demande de réduire les mouvements, et celle du hero a son bouton d'arrêt.

### Renseigner les prix

Dans `js/config.js`, remplacer `monthlyPrice: null` par un nombre. Tant que la valeur est `null`, le site affiche `[PRIX] / mois` avec la mention « Tarif à définir ».

## Parcours client

1. Le visiteur découvre l'offre et ses limites.
2. Il choisit un plan ou simule ses volumes. Le plan est toujours déduit du nombre d'essais et d'utilisateurs.
3. Le plan et les volumes sont repris dans le formulaire.
4. Il demande à être recontacté (formulaire court) ou fait une demande d'achat (configuration complète).
5. Pour un achat Essentiel ou Pro, il règle sa commande, ajoute son justificatif, vérifie le récapitulatif et le soumet. Entreprise est sur devis et ne passe pas par le paiement.
6. L'équipe vérifie le paiement à la main, puis l'instance peut être préparée.

| Plan | Condition |
| --- | --- |
| Essentiel | 10 essais au plus et 10 utilisateurs au plus |
| Pro | 50 essais au plus et 50 utilisateurs au plus |
| Entreprise | Plus de 50 essais ou plus de 50 utilisateurs |

## Paiement et justificatif

Coordonnées bancaires, moyens de paiement, fréquence et textes se règlent dans `js/payment-config.js`. Une valeur `null` s'affiche comme « [… à renseigner] ». Ce fichier est public : n'y mettre aucun accès bancaire.

Le montant à payer est `monthlyPrice` (`js/config.js`) multiplié par `billing.monthsBilled`. Tant que le prix est `null`, le montant versé ne peut pas être comparé au montant attendu.

| Statut | Changements possibles |
| --- | --- |
| En attente de paiement | Le client ajoute son justificatif |
| Justificatif transmis, En cours de vérification | L'équipe valide, refuse ou demande des informations |
| Paiement refusé, Informations complémentaires demandées | Le client renvoie un justificatif, ou l'équipe rouvre la vérification |
| Paiement validé | L'équipe peut rouvrir la vérification |

Aucun statut ne change tout seul, et valider un paiement n'active aucune instance.

### Ce qui fonctionne sans serveur, et ce qui en demande un

| Dans ce navigateur | Avec un serveur |
| --- | --- |
| Récapitulatif, copie des coordonnées, calcul de l'écart de montant | Recalcul du plan et du montant côté serveur |
| Contrôle du fichier : extension, type MIME, premiers octets, taille | Nouveau contrôle, analyse antivirus et stockage privé chiffré |
| Référence de démonstration, numérotée dans ce navigateur | Référence unique pour tous les clients |
| Suivi et vérification dans le même navigateur | Comptes, droits d'accès et journal des décisions |
| Statuts et messages affichés à l'écran | E-mails au client et à l'équipe |
| Décision manuelle, sans contrôle bancaire | Rapprochement bancaire, par une intégration autorisée |
| | Préparation et activation de l'instance |

Rien n'est transmis. La demande est gardée dans `localStorage` et le fichier dans IndexedDB, jamais en Base64. Ce stockage n'est pas sécurisé : ne pas y mettre de vrai document bancaire. Le bouton « Effacer les données de démonstration » de `verification.html` supprime tout.

Pour brancher un serveur, remplacer les fonctions de stockage de `js/payment-model.js`, puis passer `demoMode` à `false`. Les demandes de contact et Entreprise ne sont ni envoyées ni enregistrées : leur envoi se branche dans `handleSubmit` (`js/main.js`).

## Préfacturation

Le prototype en montre deux éléments, repris ici : la fonction incluse dans le plan Entreprise et l'option « Activer la préfacturation ».
L'enregistrement vidéo de référence n'a pas de piste audio et ne montre aucun autre écran de facturation pour Innogec Light. Aucune facture ni taxe n'est calculée. L'étape de paiement a été ajoutée ensuite, à la demande d'Innosoft.

## À valider par Innosoft

- Prix et devise des plans Essentiel et Pro.
- Délai de 24 heures.
- Hébergement HDS pour l'offre Light.
- Options de comportement hors du plan choisi (par exemple la préfacturation avec le plan Pro) : le site informe sans bloquer, comme le prototype.
- Volumes préremplis quand on choisit un plan : 10/10, 50/50 et 100/100.
- Taille maximale du logo : 2 Mo.
- Textes comparant Innogec Light et Innogec (section « L'essentiel d'Innogec »).
- Nom de domaine des instances, pour compléter le champ « Sous-domaine souhaité ».
- Nouveau logo et nouvelle identité visuelle.
- Page « Mentions légales », à créer. Le lien « Données personnelles » mène à la page du site Innosoft.
- Coordonnées bancaires, autres moyens de paiement acceptés, fréquence de paiement, prix HT ou TTC.
- Ordre des étapes : le client paie-t-il avant ou après la confirmation du commercial ?
- Motifs de refus et textes des statuts.
- Durée de conservation des justificatifs.
