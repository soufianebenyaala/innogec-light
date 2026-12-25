# Proposition C, Blue InnoSoft-inspired

Prototype de démonstration : site public, console client et console d'administration.
HTML, CSS et JavaScript, sans dépendance ni étape de build. Ce dossier ne dépend d'aucun autre.

## Design

Le nouveau logo « ig » donne le ton : bleu ardoise `#254560`, bleu `#1F69A0`, bleu clair `#8CCBF2`, fond nuit `#0C2740`, police Figtree et cartes superposées. La direction reste celle d'une solution d'entreprise, dans l'esprit d'InnoSoft, dont aucun élément n'est repris.

Le logo est fait d'un anneau, d'une tige et d'un point. Ces trois formes construisent les circuits du décor, les jauges, les étapes et les repères. À l'arrivée, le logo se dessine trait par trait. Le hero est un tableau de bord dont les chiffres, les barres et la courbe suivent un même curseur. Un tableau compare les plans, le simulateur place l'offre sur une carte essais × utilisateurs, et chaque étape précise qui agit et où la suivre.

Le gris des textes secondaires est un peu plus foncé que le `#6B7280` proposé, pour rester lisible sur le bleu clair.

## Lancer

Depuis ce dossier :

```
python3 -m http.server 8003
```

Puis ouvrir <http://localhost:8003>. Ouvrir `index.html` directement fonctionne aussi dans Chrome et Edge. Dans d'autres navigateurs, préférer le serveur local : ils peuvent isoler le stockage de chaque fichier.

## Comptes de démonstration

| Rôle | E-mail | Mot de passe |
| --- | --- | --- |
| Client | `customer@demo-innogec.fr` | `Demo123!` |
| Administration | `admin@demo-innogec.fr` | `Admin123!` |

La page de connexion a un bouton « Remplir » pour chaque compte.

## Parcours complet

La session est propre à chaque onglet. On peut donc suivre le parcours en se déconnectant à chaque changement de rôle, ou garder le client et l'administrateur ouverts dans deux onglets.

1. **Découvrir.** Parcourir la page d'accueil, les fonctions, les étapes et les plans.
2. **Simuler.** Dans « Simulez votre offre », régler les essais et les utilisateurs. Le plan conseillé et son explication changent aussitôt. Cliquer sur « Continuer ma demande ».
3. **Demander.** Remplir les quatre étapes avec « Continuer », « Relire ma demande », puis « Confirmer et envoyer ». Une référence `IL-…` s'affiche. Cliquer sur « Accéder à mon espace client ».
4. **Client.** Se connecter avec le compte Client. La demande est sur le tableau de bord et dans « Mes demandes », avec son historique.
5. **Administration.** Se connecter avec le compte Administration, ouvrir la demande, puis « Demander le paiement ». Le montant et les instructions complémentaires sont facultatifs.
6. **Client.** Dans « Paiements », lire les instructions, copier la référence `PAY-IL-…`, déposer un PDF, JPG ou PNG de 10 Mo au plus, puis confirmer l'envoi.
7. **Administration.** Ouvrir le justificatif, « Confirmer la réception du justificatif », puis « Valider le paiement » ou « Refuser le paiement » avec un motif.
8. **Client.** Vérifier le statut, l'historique, le message et la notification.
9. **Administration.** « Approuver la demande », puis « Marquer comme terminée ».
10. **Client.** Consulter le statut final, l'historique complet, les notifications et les documents.

À essayer aussi : « Demander des informations » (le client répond par un commentaire ou un document), « Refuser la demande », et les commentaires internes, que le client ne voit jamais.

« Réinitialiser la démo », dans le menu de l'administration, remet les données de départ.

## Organisation

| Chemin | Rôle |
| --- | --- |
| `index.html` | Site public |
| `console/` | Pages du client, et de l'administration dans `console/admin/` |
| `css/site-base.css`, `css/site.css` | Site public : structure, puis identité visuelle |
| `css/motion.css`, `js/motion/` | Mouvement et confort : entrées, compteurs, sous-menus, questions fréquentes, demande étape par étape, aperçu des fichiers |
| `css/tokens.css`, `css/console-theme.css` | Couleurs, polices et identité de la console |
| `css/shared/` | Composants et structure de la console |
| `js/core/` | Règles métier, configuration, stockage |
| `js/site/`, `js/console/` | Interface du site et de la console |
| `js/theme/` | Nom de la proposition, espace de stockage, visuels et animations |

`css/shared/`, `js/core/`, `js/site/` et `js/console/` sont identiques dans les trois propositions : une correction s'y copie dans les deux autres. Les propositions B et C partagent aussi `console/` (sauf `login.html`, qui contient le logo), `css/site-base.css`, `css/motion.css` et `js/motion/`. Les pages `console/` de A sont les mêmes, sans les fichiers de mouvement.

### Mouvement

Les scripts de `js/motion/` habillent les pages sans contenir de règle métier : prix, limites, contrôles de saisie et statuts restent dans `js/core/` et `js/site/`. Durées et courbe se règlent en tête de `css/motion.css`. Dans `js/theme/`, `brand.js` dessine la jauge en anneau, `plan-compare.js` le comparatif des plans et `timeline.js` le détail des étapes.

- Si le système demande moins d'animations, tout s'affiche directement, sans mouvement.
- Le bouton « Arrêter l'animation » du hero met les décors en pause. Ils s'arrêtent aussi quand ils sortent de l'écran.
- La progression affichée au dépôt d'un fichier est sa lecture sur l'appareil. L'aperçu s'ouvre depuis le navigateur, et le fichier n'est pas transmis.
- Si les prix sont renseignés, le tarif défile d'un montant à l'autre quand le plan conseillé change.

### Logo

Les tracés viennent du kit, sans modification. Le logo de l'en-tête et de la connexion est intégré à la page pour pouvoir s'animer, avec les mêmes tracés.

| Fichier de `assets/` | Source dans le kit du logo |
| --- | --- |
| `logo.svg` | Logo standard |
| `logo-inverse.svg`, `logo-console.svg` | Logo pour fond foncé |
| `favicon.svg`, `favicon-32.png`, `apple-touch-icon.png` | Icônes |

Le kit demande de comparer ce logo au logo officiel d'Innogec avant la mise en ligne. Si le bleu officiel est différent, remplacer `#254560`.

### Réglages

| Réglage | Fichier |
| --- | --- |
| Prix (`monthlyPrice`), limites des plans, options | `js/core/config.js` |
| Coordonnées bancaires, fréquence, formats du justificatif | `js/core/payment-config.js` |
| Statuts, textes, actions de l'administration | `js/core/workflow-config.js` |

Une valeur `null` s'affiche comme « à définir » ou « à renseigner ».

## Limites du prototype

- Rien n'est transmis : ni demande, ni message, ni e-mail, ni document, ni paiement. Une décision de l'administration change un statut, elle ne contrôle aucune opération bancaire et n'active aucune instance.
- Les données restent dans ce navigateur (`localStorage`, clé `innogec-light-proposition-c`). Un autre ordinateur ou un autre navigateur ne les voit pas.
- Le fichier du justificatif est gardé au plus 24 h dans IndexedDB, jamais en Base64. Ensuite, seules ses informations (nom, taille, date) restent. Ce stockage n'est pas sécurisé : ne pas y déposer de vrai document bancaire.
- La connexion est simulée, et les mots de passe sont visibles dans le code. Elle ne protège rien.
- Les coordonnées saisies dans une demande mettent à jour le profil du client de démonstration.

La version de production demandera un serveur : comptes et droits d'accès, base de données, dépôt et contrôle des fichiers, stockage privé, e-mails et journal des actions.
