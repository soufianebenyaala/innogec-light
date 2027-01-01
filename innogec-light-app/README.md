# Innogec Light, application

Vraie application construite à partir de la proposition B (verte) : mêmes écrans et mêmes parcours, avec des comptes, des données et des fichiers gérés par un serveur.

| Dossier | Contenu | Versions |
| --- | --- | --- |
| `innogec-light-frontend` | Site, espace client et administration | Angular 22, Node 26 LTS |
| `innogec-light-backend` | API, règles métier, e-mails | Spring Boot 4.2, Java 25 LTS |
| `compose.yaml` | Démarrage de l'ensemble | MySQL 9.7 LTS, nginx, Mailpit |

## Démarrer

Il faut [Docker](https://docs.docker.com/get-started/get-docker/). Dans ce dossier :

```sh
cp .env.example .env
docker compose up --build
```

- Site : http://localhost:8080
- E-mails reçus pendant les essais : http://localhost:8025

Avec `INNOGEC_PROFILE=demo`, la page de connexion propose deux comptes fictifs, client et administration. Leurs mots de passe sont publics : laissez ce réglage vide pour de vrais clients.

`docker compose down` arrête tout. `docker compose down -v` efface aussi toutes les données.

## Régler

Tous les réglages privés sont dans `.env`, que Git ignore. Après un changement : `docker compose up -d`.

### Votre compte d'administration

Remplissez `INNOGEC_ADMIN_EMAIL` et `INNOGEC_ADMIN_PASSWORD` (12 caractères au moins) avant le premier démarrage. Cette adresse reçoit aussi les nouvelles demandes et les messages.

### Envoyer de vrais e-mails

```sh
INNOGEC_SMTP_HOST=smtp.office365.com      # ou smtp.gmail.com
INNOGEC_SMTP_PORT=587
INNOGEC_SMTP_SECURE=true
INNOGEC_SMTP_USER=votre adresse
INNOGEC_SMTP_PASSWORD=mot de passe
INNOGEC_MAIL_FROM=votre adresse
INNOGEC_MAIL_REDIRECT_TO=votre adresse    # pour les essais : aucun e-mail ne part vers un client
```

Gmail demande un [mot de passe d'application](https://support.google.com/accounts/answer/185833). Avec Microsoft 365, l'administrateur de la messagerie doit autoriser l'envoi SMTP.

### Connexion avec Google

Dans la [console Google Cloud](https://console.cloud.google.com/auth/clients), créez un client OAuth de type « Application Web » avec ces URI de redirection autorisés :

- `http://localhost:8080/api/auth/oauth2/callback/google`
- `http://localhost:4200/api/auth/oauth2/callback/google` (développement sans Docker)
- `https://votre-domaine/api/auth/oauth2/callback/google` (production)

Copiez l'identifiant et le code secret dans `INNOGEC_GOOGLE_CLIENT_ID` et `INNOGEC_GOOGLE_CLIENT_SECRET`. Sans eux, le bouton Google est masqué et la connexion par mot de passe fonctionne.

### Plans, prix et coordonnées bancaires

Les plans et les prix sont dans `innogec-light-backend/src/main/resources/application.yml`, les coordonnées bancaires dans `.env`. Tant qu'une coordonnée manque, le client lit qu'il ne doit faire aucun virement.

## Développer

Il faut Java 21 ou plus et Node 22.22 ou plus. Dans trois terminaux :

```sh
docker compose up database mailpit
```

```sh
cd innogec-light-backend
INNOGEC_DB_PASSWORD=innogec-local SPRING_PROFILES_ACTIVE=demo INNOGEC_SMTP_HOST=localhost INNOGEC_SMTP_PORT=1025 INNOGEC_MAIL_FROM=essai@innogec-light.example ./mvnw spring-boot:run
```

```sh
cd innogec-light-frontend
npm ci
npm start
```

Le site est alors sur http://localhost:4200.

## Organisation du frontend

Un dossier par composant, avec ses quatre fichiers (`login.component.ts`, `.html`, `.css`, `.spec.ts`). `ng generate component` crée les mêmes.

| Dossier de `src/app` | Contenu |
| --- | --- |
| `core` | Règles, modèles et état partagé. `core/services` : un service par domaine pour appeler le backend |
| `shared` | Composants réutilisables |
| `site` | Site public, avec une étape de la demande par composant dans `site/request` |
| `console` | Connexion, espace client (`customer`) et administration (`admin`) |

Les styles communs à plusieurs composants sont dans `src/styles`, les aides des tests dans `src/testing`.

## Tester

```sh
cd innogec-light-backend && ./mvnw verify                  # Docker doit tourner
cd innogec-light-frontend && npm run lint && npm test -- --watch=false
```

Sur GitHub, les workflows « Backend » et « Frontend » lancent ces tests séparément, chacun quand son dossier change.

## Comment marche la connexion

- Jeton d'accès de 15 minutes et jeton de renouvellement de 14 jours, tous deux dans des cookies `HttpOnly` : aucun script de la page ne peut les lire.
- Le jeton de renouvellement est remplacé à chaque usage. Si un ancien jeton réapparaît, toute la connexion est annulée. La base n'en garde qu'une empreinte.
- Les écritures demandent en plus un jeton anti-CSRF.
- À l'inscription, un e-mail demande de confirmer l'adresse (lien valable 3 jours). Une demande envoyée avant la confirmation attend, puis part seule à l'équipe.
- « Mot de passe oublié » envoie un lien valable 1 heure, qui ne sert qu'une fois. Le nouveau mot de passe déconnecte tous les appareils.
- Trois e-mails de ce type au plus par quart d'heure et par compte.
- Sans serveur d'e-mails réglé (`INNOGEC_SMTP_HOST` vide, hors Docker Compose), la confirmation n'est pas demandée et « Mot de passe oublié » est masqué.
- Cinq échecs en dix minutes bloquent les essais suivants pour cette adresse.

## Avant une mise en production

- HTTPS, puis `INNOGEC_SITE_URL` en `https://` et `INNOGEC_SECURE_COOKIES=true`.
- `INNOGEC_SIGNING_KEY` fixe, `INNOGEC_PROFILE` vide, mot de passe de base de données fort et sauvegardes.
- À valider par Innosoft : prix, durée facturée, coordonnées bancaires, mentions légales, hébergement des données de santé.
- Un vrai serveur d'e-mails : sans lui, les clients ne peuvent ni confirmer leur adresse ni retrouver leur mot de passe.
- Pas encore prévu : documents PDF.
