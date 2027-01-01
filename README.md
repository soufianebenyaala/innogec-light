# Innogec Light

Site de présentation et de demande d'instance pour Innogec Light, version simplifiée et plus accessible d'Innogec.
HTML, CSS et JavaScript, sans dépendance ni étape de build.

## Application

La vraie application, avec comptes, base de données et e-mails, est dans [innogec-light-app](innogec-light-app/README.md) (Angular, Spring Boot, MySQL). Elle reprend la proposition B.

## Trois propositions à comparer

Chaque dossier contient un site public, une console client et une console d'administration. Le parcours, les règles, les comptes et les données de démonstration sont identiques. L'identité visuelle change. B et C ajoutent des questions fréquentes, des sous-menus et un aperçu des fichiers, et C un comparatif des plans.

| Proposition | Identité | Ouvrir |
| --- | --- | --- |
| [A, Innogec Light original](proposition-a-original-innogec-light/README.md) | Le site actuel, prune et jaune, complété par les consoles | `proposition-a-original-innogec-light/index.html` |
| [B, Green Innogec](proposition-b-green-innogec/README.md) | Verte, douce et accueillante, autour des arches du nouveau logo vert | `proposition-b-green-innogec/index.html` |
| [C, Blue InnoSoft-inspired](proposition-c-blue-innosoft-inspired/README.md) | Bleue et technologique, autour de l'anneau et de la tige du nouveau logo « ig » | `proposition-c-blue-innosoft-inspired/index.html` |

Pour les présenter, lancer un serveur à la racine :

```
python3 -m http.server 8000
```

Puis ouvrir <http://localhost:8000>, qui mène à `propositions.html`. GitHub Pages fonctionne de la même façon. Cette page de choix sert à la présentation interne et aucune proposition n'y renvoie. Pour lancer une seule proposition :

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
