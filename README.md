# Innogec Light

Site de présentation et de demande d'instance pour Innogec Light, version simplifiée et plus accessible d'Innogec.
Site statique en HTML, CSS et JavaScript, sans dépendance ni étape de build.

## Lancer et déployer

Ouvrir `index.html` dans un navigateur, ou servir le dossier :

```
python3 -m http.server 8000
```

Pour déployer, copier `index.html`, `css/`, `js/` et `assets/` sur un serveur web.

## Organisation

| Fichier | Rôle |
| --- | --- |
| `index.html` | Structure et textes |
| `css/styles.css` | Styles, couleurs en variables en tête de fichier |
| `js/config.js` | Plans, limites, prix, valeurs du simulateur, options du formulaire |
| `js/hero.js` | Scène animée du hero : la lampe et la foule de participants |
| `js/motion.js` | Animations liées au défilement et au survol |
| `js/preview.js` | Aperçu illustratif d'une instance (données fictives) |
| `js/main.js` | Navigation, simulateur, formulaire et validation |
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
5. Un commercial confirme l'offre, puis l'instance est livrée.

| Plan | Condition |
| --- | --- |
| Essentiel | 10 essais au plus et 10 utilisateurs au plus |
| Pro | 50 essais au plus et 50 utilisateurs au plus |
| Entreprise | Plus de 50 essais ou plus de 50 utilisateurs |

## Démonstration uniquement

La demande n'est ni envoyée ni enregistrée, et l'écran final le dit. L'envoi réel se branche dans `handleSubmit` (`js/main.js`).

## Préfacturation

Le prototype en montre deux éléments, repris ici : la fonction incluse dans le plan Entreprise et l'option « Activer la préfacturation ».
L'enregistrement vidéo de référence n'a pas de piste audio et ne montre aucun autre écran de facturation pour Innogec Light. Aucun calcul, paiement ou facture n'a donc été ajouté.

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
