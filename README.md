# CRM Angular 22 — solution du TP (formation débutant, 4 jours)

Mini CRM de gestion de clients : connexion, liste paginée avec recherche, création / édition / suppression.
C'est la **solution de référence** du TP. Elle est écrite avec les APIs _stables_ d'Angular 22 et sert de
corrigé aux stagiaires (énoncé : [`docs/TP-ENONCE.md`](docs/TP-ENONCE.md)).

| Document                                               | Contenu                                                                                  |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| [`docs/TP-ENONCE.md`](docs/TP-ENONCE.md)               | Énoncé pour les stagiaires : 11 étapes, critères d'acceptation, indices, pièges          |
| [`docs/REVIEW-FORMATION.md`](docs/REVIEW-FORMATION.md) | Review du support Slidev + de l'ancien TP, tenabilité en 4 jours, propositions, planning |

## Stack

| Brique                 | Version                                     | Remarque                                                |
| ---------------------- | ------------------------------------------- | ------------------------------------------------------- |
| Angular / CLI          | 22.3                                        | standalone, zoneless, `OnPush` par défaut, TypeScript 6 |
| Angular Material / CDK | 22.3                                        | thème Material 3                                        |
| Formulaires            | **Signal Forms** (`@angular/forms/signals`) | stables en 22                                           |
| Données serveur        | `httpResource` + `HttpClient`               | lecture : `httpResource` ; écriture : `HttpClient`      |
| Tests unitaires        | Vitest 5 + jsdom (`ng test`)                | runner par défaut depuis Angular 21                     |
| Tests E2E              | Playwright                                  | front **et** back réels                                 |
| Back                   | Express 5, JWT, `node --test`               | JSON sur disque, aucune base à installer                |

## Prérequis

- **Node ≥ 22.22.3**, ou ≥ 24.15, ou ≥ 26 (exigence de la CLI Angular 22 ; `.tool-versions` fournit Node 26.7.0 pour asdf).
  Avec une version plus ancienne, `ng` refuse de démarrer : c'est volontaire côté Angular.
- npm ≥ 11 (fourni avec Node 24+).
- Google Chrome (pour les tests E2E, voir plus bas).

## Démarrage rapide

Deux terminaux :

```bash
# Terminal 1 — API (http://localhost:3000)
cd back
npm install
npm start

# Terminal 2 — application (http://localhost:4200)
cd front
npm install
npm start
```

Comptes de démonstration : `alice@crm.test` / `alice` et `bob@crm.test` / `bob`.

Le front appelle `/api/...` ; le serveur de développement redirige vers `http://localhost:3000`
(`front/proxy.conf.json`). Aucun problème de CORS en développement, aucune URL en dur dans le code.

## Scripts

### `front/`

| Commande                          | Effet                                                                   |
| --------------------------------- | ----------------------------------------------------------------------- |
| `npm start`                       | serveur de dev + proxy `/api`                                           |
| `npm run build`                   | build de production (budgets de taille actifs)                          |
| `npm test`                        | tests unitaires en mode watch (`npm run test:ci` : une seule exécution) |
| `npm run lint`                    | ESLint (`angular-eslint`, préfixe `crm`)                                |
| `npm run format` / `format:check` | Prettier                                                                |
| `npm run e2e`                     | tests Playwright (démarre le back et le front s'ils ne tournent pas)    |
| `npm run e2e:install`             | télécharge le Chromium de Playwright (une fois)                         |

> E2E avec le Chrome déjà installé, sans téléchargement : `PW_CHANNEL=chrome npm run e2e`.
> Les tests E2E créent puis suppriment leurs propres données ; pour repartir d'une base propre : `cd back && npm run reset`.

### `back/`

| Commande        | Effet                                                                     |
| --------------- | ------------------------------------------------------------------------- |
| `npm start`     | API sur le port 3000                                                      |
| `npm run dev`   | idem avec rechargement automatique                                        |
| `npm test`      | tests d'API (`node --test`)                                               |
| `npm run reset` | remet la base (`data/db.json`) à l'état de `data/seed.json` (200 clients) |
| `npm run seed`  | régénère `data/seed.json` (inutile en usage normal)                       |

Variables d'environnement : `PORT` (3000), `JWT_SECRET`, `TOKEN_TTL` (`1h` par défaut), `CORS_ORIGIN`.
Pour **voir l'expiration de session** en direct : `TOKEN_TTL=30s npm start`, se connecter, attendre 30 s, cliquer sur « Clients ».

## API

| Méthode  | URL                            | Rôle                                                                                   |
| -------- | ------------------------------ | -------------------------------------------------------------------------------------- |
| `POST`   | `/auth/login`                  | `{ email, password }` → `{ token, user }` (401 si identifiants invalides)              |
| `GET`    | `/consumers?q=&_page=&_limit=` | liste filtrée (nom, prénom, e-mail) ; total dans l'en-tête `X-Total-Count`             |
| `GET`    | `/consumers/:id`               | un client (404 si inconnu)                                                             |
| `POST`   | `/consumers`                   | création (201) ; 400 `{ message, errors: { champ: texte } }` si invalide               |
| `PUT`    | `/consumers/:id`               | remplacement des champs métier ; `id` et `createdAt` conservés, `updatedAt` mis à jour |
| `DELETE` | `/consumers/:id`               | suppression (204)                                                                      |

Toutes les routes `/consumers` exigent `Authorization: Bearer <token>` (**vrai** 401 sinon : token absent, invalide ou expiré).

## Architecture du front

```
front/src/app/
  app.config.ts          providers globaux : router, HttpClient + interceptors, locale fr
  app.routes.ts          routes lazy, guard sur toutes les pages sauf /login
  core/                  singletons applicatifs
    auth/                Authentication (signals), authGuard, authInterceptor, lecture du JWT
    http/                token API_BASE_URL, errorInterceptor
  shared/                briques réutilisables : PhonePipe, Autofocus, ConfirmDialog, paginateur FR
  features/
    auth/login/          formulaire de connexion (Signal Forms)
    home/  not-found/
    consumers/           consumer-api (httpResource), liste, formulaire création/édition
  testing/fakes.ts       jeux de données de test
front/e2e/               scénarios Playwright
```

### Règles appliquées partout

- Composants **standalone**, détection de changement **OnPush** (défaut en v22), application **zoneless**.
- `inject()` plutôt que l'injection par constructeur ; aucun `any` ; `strict`, `noUncheckedIndexedAccess`, `strictTemplates`.
- État local = `signal` / `computed` / `linkedSignal`. Pas d'abonnement manuel sans `takeUntilDestroyed`.
- Templates : `@if` / `@for (… track …)` ; pas de logique lourde dans le HTML.
- Routes **lazy** (`loadComponent` / `loadChildren`), guard et interceptors **fonctionnels**.
- Chaque requête a ses trois états : chargement, erreur (avec « Réessayer »), vide.
- Le jeton n'est envoyé qu'à l'API (`API_BASE_URL`), jamais à un autre domaine.
- Accessibilité : `lang="fr"`, lien d'évitement, labels, `aria-label` sur les boutons-icônes, régions `role="alert"`, titres de page par route.
- Commentaires de code en anglais, interface en français.

### Nommage (défauts de `ng generate` en v22)

Fichiers sans suffixe `.component` / `.service` : `login.ts`, `consumer-list.ts`, `auth-guard.ts`, `phone-pipe.ts` ;
classes `Login`, `ConsumerList`, `PhonePipe`. Le préfixe de sélecteur est `crm-`.
Vous croiserez en entreprise `login.component.ts` / `LoginComponent` : même chose, ancienne convention.

## Si vous travaillez sur un projet plus ancien (v15 → v21)

Ce code utilise du Angular 22. Équivalences utiles à connaître :

| Ici (v22)                              | Dans un projet ancien                                                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `@Service()`                           | `@Injectable({ providedIn: 'root' })`                                                                                     |
| Signal Forms (`form()`, `[formField]`) | Reactive Forms (`FormGroup`, `[formGroup]`, `formControlName`) — voir bonus de l'énoncé                                   |
| `httpResource(() => …)`                | `http.get()` + `toSignal()` ou `async` pipe                                                                               |
| `@if` / `@for` / `@switch`             | `*ngIf` / `*ngFor` / `ngSwitch` (CommonModule)                                                                            |
| `input()` / `output()` / `model()`     | `@Input()` / `@Output()`                                                                                                  |
| `inject(Service)`                      | injection par constructeur                                                                                                |
| `CanActivateFn`, `HttpInterceptorFn`   | classes `CanActivate`, `HttpInterceptor` (depuis ~v15 les fonctions existent déjà)                                        |
| Zoneless + `OnPush`                    | `zone.js` + `Default`                                                                                                     |
| Vitest                                 | Karma + Jasmine (ou Jest)                                                                                                 |
| `ChangeDetectionStrategy.Eager`        | `ChangeDetectionStrategy.Default`                                                                                         |
| Pas de `NgModule`                      | `NgModule` + `declarations` (en v15–v18 : possible de migrer vers standalone avec `ng generate @angular/core:standalone`) |

## Sécurité : choix pédagogiques à connaître

- Le jeton JWT est stocké en `sessionStorage` : simple et lisible pour apprendre, mais accessible à un script injecté (XSS).
  En production, préférer un cookie `HttpOnly` + `SameSite` posé par le serveur.
- Le back est un **outil d'apprentissage** : pas de limitation de débit, pas de refresh token, base en fichier JSON.
  Les mots de passe y sont néanmoins hachés (`scrypt` + sel).
