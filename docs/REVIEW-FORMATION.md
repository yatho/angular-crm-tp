# Review de la formation Angular débutant (4 jours)

Périmètre : support Slidev (`pages/sass.md`, `pages/typescript.md`, `pages/angular.md`, `pages/advanced.md`, `slides.md`), QCM (`certification/`), ancien TP (`Angular-christophe-formation` : `angularCRM` en Angular 16 + `AngularCRM-back`).
Objectif visé : **des stagiaires capables d'intégrer un projet Angular réel, en version ≥ 15, pas forcément la dernière.**
Références de lignes : `fichier:ligne` dans le dépôt Slidev à la date de la review. Les faits d'API ont été vérifiés dans les sources installées d'**Angular 22.3.2** (CLI 22.3.0), pas de mémoire.

---

## 1. Verdict

| Question | Réponse courte |
|---|---|
| **Le contenu est-il cohérent ?** | **Pas encore.** Bon fil rouge (un CRM), mais 8 défauts bloquants (code qui ne compile pas ou se contredit), des noms de classes/fichiers qui changent d'une section à l'autre, deux fichiers de QCM qui divergent. Voir §3. |
| **Est-ce complet pour travailler sur un projet réel ≥ v15 ?** | **Non.** Le support cible Angular 22 *uniquement*. Un stagiaire qui arrive sur un projet v15–v19 y trouvera des `NgModule`, des `*ngIf`, de l'injection par constructeur, des `@Input()`, Karma/Jasmine, des guards/interceptors en classes, et n'a **rien** vu de tout cela. Manquent aussi : cycle de vie, `ng-content`, RxJS opérationnel (`switchMap`, `debounceTime`), erreurs HTTP, lazy loading des routes, paramètres de route. Voir §4. |
| **Est-ce tenable en 4 jours ?** | **Non en l'état** : ≈ 25–27 h de contenu pour ≈ 22 h utiles. Tenable en coupant ≈ 3–4 h de cours et en fournissant un *starter* pour le TP. Voir §6. |
| **Le TP existant est-il bon ?** | **Non.** Angular 16 sans signals, bugs fonctionnels (la modification crée un doublon), back-end sans vérification réelle du jeton, aucun énoncé écrit. Voir §5. |
| **Le nouveau TP ?** | Fait, fonctionnel et testé : `front/` + `back/` + `docs/TP-ENONCE.md` (§10). |

**Priorité n°1** : corriger les 8 défauts bloquants (≈ ½ journée). **Priorité n°2** : ajouter la « carte des versions 15 → 22 » et les notions d'entreprise manquantes (≈ 2 h de contenu) en compensant par des coupes (§7).

---

## 2. Ce qui est bien (à conserver)

- Un **fil rouge unique** (le CRM) du début à la fin : motivant, réaliste, réutilisable.
- Le deck est **à jour** : signals, `@if/@for`, `input()/output()`, guards et interceptors fonctionnels, Signal Forms, `resource`/`httpResource`, tests Vitest. Toutes ces APIs existent et sont stables dans 22.3.2.
- Bonne idée d'enseigner **TypeScript puis Sass puis Angular** : les débutants arrivent avec des lacunes TS.
- Les slides sur les **Signal Forms** et `resource` sont parmi les premières du marché francophone.
- La section « **TD** » (`angular.md:4026-4102`) existe : il suffisait de la développer en énoncé (c'est fait dans `docs/TP-ENONCE.md`).

---

## 3. Le support : anomalies

### 3.1 Bloquantes (code qui ne marche pas, contradictions)

| # | Où | Problème | Correction |
|---|---|---|---|
| B1 | `angular.md:4132-4316` | La section « E2E » présente un fichier **Playwright** (`:4132`) puis les API de **Protractor** (`browser.get`, `element(by.css…)` — `:4164-4196`). Protractor est abandonné depuis 2023 et incompatible avec le premier exemple. | Section 100 % Playwright ; s'appuyer sur `front/e2e/crm.spec.ts` de ce dépôt. |
| B2 | `angular.md:1466` vs `:222` | `protected title = "angular-crm"` (chaîne) en `:1466`, mais `protected readonly title = signal("angular-crm")` en `:222`. Un gabarit qui appelle `title()` ne compile pas avec la version `:1466`. | Une seule version (le `signal`) partout. |
| B3 | `angular.md:2081`, `:2913` | `this.loginForm.value.login` est de type `string \| undefined` (formulaire typé, Partial) et est passé à un paramètre `string` → **erreur de compilation** en mode strict. | `NonNullableFormBuilder` + `getRawValue()`, ou migrer l'exemple vers Signal Forms. |
| B4 | `angular.md:984-985` | Le snippet met `[formControl]="password"` **et** `formControlName="password"` sur le même `<input>`, avec un commentaire `// …` à l'intérieur de la balise : balisage invalide et directives incompatibles. | Deux exemples séparés. |
| B5 | `angular.md:918-933` | Slide « Typed forms » : les contrôles sont déclarés `FormControl = new FormControl("")` — **sans type générique**, donc `FormControl<any>` : l'exemple ne montre pas ce qu'il annonce. | `FormControl<string>` / `new FormControl('', { nonNullable: true })`. |
| B6 | `angular.md:2718` vs `:2868` | `:2718` : « avec Angular 22+, `provideHttpClient()` n'est pas nécessaire » ; `:2868` : « ajoutez `provideHttpClient()` ». **Vrai en v22** (`HttpClient` est `providedIn: 'root'`, vérifié), **faux en v15-21**, et indispensable dès qu'on ajoute des interceptors (`provideHttpClient(withInterceptors(…))`). | Une slide « selon votre version » + dire que les interceptors imposent `provideHttpClient(...)`. |
| B7 | `angular.md:1237` | `{ validator: emailMatcher }` : l'option s'appelle `validators` (la forme singulière est dépréciée). | `{ validators: emailMatcher }`. |
| B8 | `angular.md:1650-1651` | `FormError.errors` fait `Object.keys(this.field?.errors as object)` : **lève une `TypeError` quand `errors` est `null`**, ce qui est le cas d'un champ valide. Le `as object` masque le problème au compilateur. | `Object.keys(this.field?.errors ?? {})`. |

### 3.2 Inexactitudes factuelles

| Où | Texte | Réalité |
|---|---|---|
| `angular.md:1363` | « Angular Material is a *css framework* » | Bibliothèque de **composants** UI (Material Design), pas un framework CSS. |
| `angular.md:2429` | « Observables are a new notion introduced in Angular » | Concept de **RxJS**, indépendant d'Angular (Angular ≥ 2 l'utilise massivement). |
| `angular.md:3138` | « Since Angular 17.1, `input()`… » | `input()` : **17.1** ; `output()` : **17.3** ; `model()` : 17.2. Les trois n'ont pas la même version. |
| `angular.md:551` | `*ngIf/*ngFor/*ngSwitch` « deprecated since Angular 19 » | `@deprecated 20.0` dans les sources d'`@angular/common` 22.3.2. |
| `angular.md:324` | TVA à `* 0.196` | Taux de 19,6 % supprimé en 2014 (20 %). Exemple trompeur, surtout dans une formation française. |
| `angular.md:440` | `class="btn btn-default"` | Classes **Bootstrap 3** (2013) dans un cours Angular Material. |
| `sass.md:11` | « SASS is a CSS preprocessor that generates SCSS and CSS » | Sass **compile** du SCSS (ou de la syntaxe indentée `.sass`) **vers** CSS ; il ne génère pas du SCSS. |

### 3.3 Incohérences internes

- **Noms** : `Login` / `LoginComponent`, `App` / `AppComponent`, `Authentication` / `AuthenticationService` selon les slides. Choisir le style `ng generate` v22 (`login.ts`, `Login`) — c'est celui de la nouvelle solution — et signaler l'ancien (`login.component.ts`).
- **Langue** : texte en anglais, exemples et libellés d'interface en français.
- **Références en avant** : `signal()` utilisé dès `:222` mais enseigné en `:3064` ; les tests (`:1294`) arrivent avant les services (`:1773`) et HTTP (`:2701`) alors qu'ils en ont besoin.
- **`advanced.md` orphelin** : non inclus dans `slides.md`, donc jamais présenté ni exporté.
- **PDF d'export** daté du 2025-09-26 : en retard sur le contenu (Angular 22).
- **Runner de tests** : Jest (section TypeScript), Vitest (section Angular), **Jasmine/Karma** dans le QCM (Q34). Trois outils pour un même cours.
- **Un seul commentaire de compatibilité** (`angular.md:1791`, « Before Angular 22 ») dans tout le deck, alors que l'objectif est ≥ v15.

### 3.4 TypeScript (`typescript.md`)

- `import * from './circle'` (`:1557`) : syntaxe invalide (il faut `import * as circle from …`).
- Slide « **Overload** » (`:1417`) qui montre en réalité de l'**override** (redéfinition dans une classe fille).
- `tsconfig` d'exemple avec `module: amd`, `target: es5`, `outFile` (`:236`) : configuration d'avant 2018, très éloignée de celle d'un projet Angular (`strict`, `ES2022`, `moduleResolution: bundler`).
- Exemples avec `==` (`:676`) qui **ne compilent pas** (comparaisons entre types sans recouvrement), présentés comme valides.
- **Manquent** pour un projet réel : génériques, `async/await` et `Promise`, décorateurs (omniprésents en Angular), mode `strict` et ses conséquences, `Pick/Omit/Record/Partial/Readonly`, *type narrowing* (`typeof`, `in`, `instanceof`, type guards), `map/filter/reduce`, modules ES (`import/export`).

### 3.5 Sass (`sass.md`)

- `@forward` mal expliqué (`:167`) ; variable forwardée deux fois avec `!default` (`:308`) → erreur de Dart Sass ; `unitless()` global déprécié (`:399`) ; préfixes vendeurs obsolètes (Autoprefixer s'en charge).
- **Aucun Angular** : rien sur l'encapsulation (`ViewEncapsulation`, `:host`, `::ng-deep`), les styles globaux vs composant, le thème Angular Material (`mat.theme`), les *custom properties* CSS. C'est pourtant ce que l'on touche tous les jours.

### 3.6 QCM (`certification/`)

- 40 questions : **0 sur Sass, ≈ 0 sur TypeScript** alors que ce sont deux des trois parties du cours.
- **Absents** : services/DI, `HttpClient`, signals, `inject()`, guards fonctionnels, lazy loading, `@if/@for`.
- Seuil « plus de 75 % » = **exactement 30/40** : ambigu (« plus de » ou « au moins » ?).
- Règle de notation des questions à réponses multiples **non définie**.
- Questions défectueuses ou à réécrire :
  - **Q12** : `on-click="doSomething()"` (réponse C, marquée fausse) est la **forme canonique** valide d'Angular → deux bonnes réponses, une seule comptée.
  - **Q32** : ambiguë — `ngForm` et `ngModelGroup` *existent* ; ce sont des directives des formulaires pilotés par le template, pas « réactifs ».
  - **Q34** : réponse attendue Jasmine + Karma ; depuis Angular 21 le runner **par défaut** est Vitest (réponse E aussi juste), et le deck enseigne Vitest.
  - **Q14 à Q17** (`@NgModule`, `bootstrap`, `ng g module`, `RouterModule`) : questions « legacy » alors que le deck enseigne le standalone ; à conserver sous forme de **questions de lecture** (« que fait ce `NgModule` ? ») plutôt que de savoir produire.
- `QCM.md` et `QCM-without-answer.md` **divergent** : deux sources à maintenir à la main.

---

## 4. Couverture vs « intégrer un projet réel ≥ v15 »

| ✅ Présent | ⚠️ Faible | ❌ Absent |
|---|---|---|
| composants, binding, control flow, formulaires, DI, router + guards fonctionnels, `HttpClient` + interceptors, signals de base, pipes, tests de base | `OnPush`/zoneless (mentionnés, pas pratiqués), RxJS (pas d'opérateurs en situation), sécurité (token) | cycle de vie, `takeUntilDestroyed`/`DestroyRef`, `toSignal`/`toObservable`, `model()`, `viewChild`, `ng-content`, `@defer`, **lazy routing** (`loadComponent`/`loadChildren`), paramètres de route/`withComponentInputBinding`, resolvers, `switchMap`/`debounceTime`/`tap`/`BehaviorSubject`, **erreurs HTTP** (`HttpErrorResponse`, 401/403), spies/mocks/`fakeAsync`, environnements/configuration, `ng build/lint/update`, ESLint/Prettier, **NgModule/`*ngIf`/constructeur/`@Input` en lecture**, accessibilité, DevTools |

**Le manque le plus lourd pour l'objectif** : un stagiaire qui arrive en mission sur un projet v15–v19 n'a **aucune clé de lecture** de ce qu'il va trouver. Ce n'est pas un détail : c'est la raison d'être de la formation.

---

## 5. L'ancien TP (Angular 16)

### Front (`angularCRM`)

| Défaut | Détail |
|---|---|
| **Bug fonctionnel** | `consumer-fiche.component.ts:55-61` : en modification, l'application envoie un **`POST`** → création d'un doublon au lieu d'une mise à jour. |
| `PUT` incomplet | La mise à jour renvoie un objet sans `createdAt` : la date de création est perdue. |
| Souscriptions | `subscribe` imbriqués, héritage d'une classe `UnsubscribeComponent` pour nettoyer à la main. |
| URLs | Écrites en dur dans les services. |
| Interceptor | Classe (ancien style), ajoute le `Bearer` à **toutes** les origines (fuite de jeton vers des domaines tiers), ne gère **aucun** 401. |
| Guard | Retourne `false` : la navigation échoue en silence. |
| Formulaires | `UntypedFormGroup`/`UntypedFormControl` : typage désactivé. |
| Routage | Aucun lazy loading. |
| Accessibilité | `lang="en"` sur une application française, icônes sans `aria-label`. |
| Tests | 12 specs, **3 seulement** testent quelque chose ; le deck annonce Vitest/Jest, le projet est sur Karma/Jasmine. |
| Écart avec le cours | Le cours enseigne des signals/`resource`/Signal Forms (Angular 22) ; le TP est en Angular 16 sans aucun signal. |
| **Énoncé** | Aucun énoncé écrit dans les dépôts ; la correction est dans un dépôt externe (`yatho/angular-crm-juin`). |

### Back (`AngularCRM-back`)

| Défaut | Détail |
|---|---|
| **Sécurité factice** | `jwt.verify(token, secret, callback)` : avec un callback, l'erreur **n'est jamais levée** → toute requête portant n'importe quel `Bearer` est acceptée. Le 401 n'existe pas. |
| Dépendances | `body-parser` utilisé sans être déclaré ; `json-server` 0.14 (2019). |
| Secret | En dur dans le code. |
| Mots de passe | En clair. |
| Données | Pas de commande de réinitialisation de `db.json`. |

---

## 6. Tenabilité en 4 jours

Base : 4 × 7 h = 28 h brutes ≈ **22–23 h utiles** (pauses, café, questions, imprévus).

| Bloc | Cours | Pratique |
|---|---|---|
| Sass (24 slides) | ≈ 1 h | 20–30 min |
| TypeScript (114 slides) | 3 – 3,5 h | ≈ 1 h |
| Angular (229 slides + `advanced.md`) | 6,5 – 7 h | **TP : 11 – 14 h** pour des débutants |
| QCM | — | 1 h |
| **Total** | **≈ 12 h** | **≈ 13 – 16 h** |

**≈ 25 – 27 h pour 22 – 23 h disponibles : non tenable tel quel.** Le risque réel : le TP est sacrifié (alors que c'est là qu'on apprend), ou la dernière demi-journée est escamotée (tests, build, QCM).

Pour tenir, **les deux leviers ensemble** :

1. **Couper ≈ 3 – 4 h de cours** (§7, P3) pour passer à ≈ 8,5 h : NgModule détaillé → 3 slides de lecture, Signal Forms avancés/validateurs asynchrones (`advanced.md`) → bonus, `injectAsync` / AI-MCP / ARIA détaillé / Router expérimental → annexes, Sass 24 → ≈ 12 slides, Jest TypeScript (17 slides) → déplacé dans la partie tests Angular, Protractor supprimé.
2. **Fournir un starter** (projet + squelette + thème déjà faits) et distinguer **TP complet (≈ 15 h)** et **parcours allégé (≈ 11,5 h)** — c'est ce que fait `docs/TP-ENONCE.md`.

Résultat visé : 8,5 h de cours + 11,5 h de TP + 0,7 h de QCM + récapitulatifs ≈ **22 h**. **Cela tient sans aucune marge** : prévoir des soupapes (§9).

---

## 7. Propositions

### P0 — Corriger (≈ ½ jour)

1. Les 8 bloquants B1–B8 (§3.1) et les inexactitudes (§3.2).
2. **Un seul runner de tests** : Vitest pour Angular ≥ 21 ; mentionner en une slide Karma/Jasmine (et Jest) pour les projets plus anciens. Réaligner le QCM.
3. Réécrire la section E2E en Playwright pur.
4. **Synchroniser les noms** de classes et de fichiers avec les défauts `ng generate` v22 ; une slide « avant, on écrivait `login.component.ts` / `LoginComponent` ».
5. **Une langue** : anglais ou français, pas les deux dans une même slide.
6. Inclure `advanced.md` dans `slides.md` (en annexe) **ou** le supprimer. Republier le PDF.

### P1 — Ajouter (≈ 2 h de contenu, à compenser par P3)

1. **Carte des versions 15 → 22** (1 slide-tableau, 15 min) et « **Ce que vous verrez en entreprise** » (30 min) : `NgModule`, `*ngIf/*ngFor`, constructeur DI, `@Input/@Output`, guards/interceptors en classes, Karma/Jasmine, `zone.js`, `ChangeDetectionStrategy.Default`. Un tableau « ancien ↔ nouveau » existe dans le `README.md` de la solution.
2. **TypeScript** : génériques, `async/await`/`Promise`, décorateurs, `strict` + `tsconfig` d'un projet Angular, `Pick/Omit/Partial/Record/Readonly`, *narrowing*.
3. **Angular** : cycle de vie, `ng-content`, `viewChild`, `model()`, **lazy routing + paramètres de route**, `takeUntilDestroyed`, `toSignal`, `switchMap/debounceTime`, **erreurs HTTP**, `@defer`, directives d'attribut, environnements/configuration.
4. **Sass → « Styler dans Angular »** : encapsulation, `:host`, `::ng-deep` (et pourquoi l'éviter), styles globaux vs composant, thème Material, *custom properties*, `@use`, responsive.

### P2 — Approfondir

1. **Reactive Forms typés, en lecture** (30 min) : ils sont omniprésents dans les projets v15–v20 même si le TP utilise Signal Forms. Le bonus A du TP les fait écrire.
2. **`OnPush` et zoneless** : pourquoi ça marche avec les signals.
3. **DI** : `providedIn`, `InjectionToken`, `provide*`, hiérarchie d'injecteurs (cf. `API_BASE_URL` et les `providers` de route dans la solution).
4. **RxJS vs signals** : quand utiliser quoi (règle de départ : signals pour l'état, RxJS pour les flux d'événements).
5. **Sécurité** : où stocker un jeton (mémoire, `sessionStorage`, cookie `HttpOnly`), XSS et sanitisation Angular.
6. **Débogage** : Angular DevTools, onglet *Réseau*, lecture d'une stack trace Angular.

### P3 — Alléger / couper (≈ 3 – 4 h)

| Sujet | Action | Gain |
|---|---|---|
| `NgModule` en détail | 3 slides « à lire » | ≈ 30 min |
| Class guards / interceptors | 1 slide « legacy » | ≈ 15 min |
| Signal Forms avancés (validateurs asynchrones, `advanced.md`) | Bonus | ≈ 45 min |
| `injectAsync`, AI / MCP, ARIA détaillé (6 slides), Router expérimental 21.1 | Annexes | ≈ 45 min |
| Sass (24 → ≈ 12 slides) | Garder variables, nesting, mixins, `@use`, partials | ≈ 30 min |
| Jest TypeScript (17 slides) | Fusionner dans le chapitre tests d'Angular | ≈ 30 min |
| Protractor | Supprimer | ≈ 15 min |

### P4 — Pédagogie

- **Points de contrôle** « à vous » toutes les ≈ 20 min et slide de récapitulatif en fin de journée.
- Chaque exercice a un **énoncé, des critères d'acceptation et une solution** (modèle : `docs/TP-ENONCE.md`).
- Notes présentateur dans les slides ; supprimer les `transform: scale(0.6/0.8)` qui rendent le code illisible au fond de la salle.
- Annoncer en première slide ce que les stagiaires **sauront faire** le jeudi soir (liste de compétences) : c'est aussi la grille du QCM.

---

## 8. QCM : refonte proposée

Même durée (40 questions, ≈ 40 min), mais **équilibrée** :

| Domaine | Aujourd'hui | Proposé |
|---|---|---|
| TypeScript | ≈ 0 | 7 |
| Sass | 0 | 3 |
| Angular — composants, binding, control flow | — | 8 |
| Angular — signals, `input/output/model` | — | 5 |
| Angular — services, DI, `inject` | — | 4 |
| Angular — formulaires | — | 4 |
| Angular — router (lazy, guards, params) | — | 4 |
| Angular — HTTP (`httpResource`, interceptors, erreurs) | — | 3 |
| Angular — tests, build | — | 2 |

Règles : **une** règle de notation écrite en première page (réponses multiples : tout ou rien, ou points partiels — choisir) ; seuil explicite (« **au moins** 30/40 ») ; corriger Q12, Q32, Q34 et réécrire Q14-17 en questions de lecture (§3.6) ; **une seule source** (YAML ou JSON) d'où l'on génère `QCM.md` et `QCM-without-answer.md`.

---

## 9. Planning 4 jours proposé

Base : ≈ 5 h 30 – 5 h 50 utiles par jour. Les cours sont courts (15 – 30 min) et **juste avant** l'étape du TP qui les met en œuvre.

| | Matin | Après-midi |
|---|---|---|
| **J1** | Prépa/environnement 0:30 · **TypeScript essentiel** 2:30 (cours + exos) | Sass/SCSS essentiel + « styler dans Angular » 0:45 · `ng new`, structure, composant, binding, control flow → **TP 1–2** (starter) 1:30 · récap 0:15 |
| **J2** | Signals, `input/output/model` · services, DI, `inject` · Signal Forms (3 × 0:30) · **TP 3 — connexion** 2:00 | Router : lazy, paramètres, guards 0:30 · **TP 4 — auth + routes + guard** (début) 1:15 · récap 0:15 |
| **J3** | **TP 4** (fin) 0:45 · RxJS essentiel + `HttpClient` + interceptors 0:45 · **TP 5** 1:00 | `resource`/`httpResource` 0:30 · **TP 6 — liste + recherche** 2:00 · récap + marge 0:30 |
| **J4** | **TP 7 — pagination** 1:00 · **TP 8 — création/édition** 2:00 | **TP 9 — suppression** 0:30 · tests : cours 0:20 + **TP 10** 0:40 · build/lint/E2E (démo) 0:15 · **carte des versions 15 → 22** 0:20 · **QCM** 0:40 |

**Soupapes si l'on prend du retard** (dans cet ordre) : (1) étape 10 réduite à 3 tests, démonstration du reste ; (2) étape 7 fournie (paginateur) ; (3) étape 9 fournie ; (4) bonus supprimés ; (5) QCM raccourci à 25 questions.

---

## 10. Le nouveau TP (livré dans ce dépôt)

Dossier : `angular-crm-tp/` — `front/` (Angular 22.3), `back/` (Express 5), `docs/`. Ancien dossier laissé intact ; aucun fichier du dépôt Slidev modifié.

### Ce qui a été fait différemment (et pourquoi)

| Sujet | Ancien TP | Nouveau TP |
|---|---|---|
| Version | Angular 16 | **22.3** : standalone, zoneless, `OnPush` par défaut |
| Lecture des données | `HttpClient` + `subscribe` | **`httpResource`** réactif ; `linkedSignal` pour garder lignes/total pendant le chargement |
| Formulaires | `UntypedForm*` | **Signal Forms** (login, recherche avec `debounce`, création/édition) |
| Modification d'un client | `POST` (doublon) | `PUT` ; corps sans `id`/`createdAt` ; **testé** unitairement **et** en E2E |
| Authentification | Guard `false`, interceptor classe, jeton envoyé partout | Guard → `UrlTree` + `returnUrl` filtré ; interceptors fonctionnels ; jeton **uniquement** vers `API_BASE_URL` ; **401 → déconnexion + redirection** |
| URLs | En dur | `InjectionToken API_BASE_URL` + proxy de dev |
| Lazy loading | Aucun | `loadComponent` / `loadChildren` ; bundle initial 513 kB (125 kB gz) sous budget |
| États d'écran | Aucun | Chargement, erreur (+ « Réessayer »), vide, partout |
| Accessibilité | `lang="en"`, icônes muettes | `lang="fr"`, lien d'évitement, labels, `aria-label`, `role="alert"`, région `aria-live`, titres par route |
| Back | `jwt.verify` à callback, mots de passe en clair | `jwt.verify` synchrone dans `try/catch` (vrai 401), `scrypt`, pagination + `X-Total-Count`, validation 400 par champ, `reset`, 17 tests |
| Tests | 12 specs dont 3 réelles | **87 tests unitaires** (Vitest) + **11 scénarios E2E** (Playwright, front et API réels) + 17 tests d'API |
| Qualité | — | `strict`, `noUncheckedIndexedAccess`, `strictTemplates`, ESLint (`angular-eslint`), Prettier, budgets de build — **0 erreur, 0 avertissement** |
| Énoncé | Aucun | `docs/TP-ENONCE.md` : 11 étapes, durées, critères d'acceptation, indices graduels, pièges, parcours allégé, bonus |

### Faits d'API vérifiés dans Angular 22.3.2 (utiles pour corriger le deck)

- `@Service()`, `injectAsync`, `ChangeDetectionStrategy.Eager` **existent** ; `ChangeDetectionStrategy.Default` est déprécié. Le CLI génère `@Service()`.
- **Défauts de `ng new`** : zoneless, `OnPush`, Vitest (`--test-runner` : `vitest` ou `karma`), noms de fichiers « 2025 » sans suffixe (`--file-name-style-guide` : `2025` ou `2016`).
- **Signal Forms stables** : `form()`, `[formField]`, `[formRoot]`, règles `required/email/minLength/pattern/debounce`, `submission.action`, erreurs avec `fieldTree`. `debounced()` (utilitaire de signal) est **expérimental** : pour temporiser un champ, utiliser la règle `debounce` du formulaire.
- **`httpResource` / `resource` stables** ; `headers()`, `reload()`, `isLoading()`, `hasValue()`, `error()`. **Piège** : `value()` **lève une exception** quand la ressource est en erreur → toujours `hasValue()` d'abord. À ajouter au deck.
- `HttpClient` est `providedIn: 'root'` : `provideHttpClient()` n'est pas nécessaire **sauf** pour `withInterceptors`/`withFetch`.
- `*ngIf`/`*ngFor`/`*ngSwitch` : `@deprecated 20.0`.
- Prérequis CLI 22.3 : Node `^22.22.3 || ^24.15.0 || >=26` (l'environnement d'origine avait Node 24.2 : trop ancien).
- **Tests** : `fixture.whenStable()` et les *harnesses* Material **attendent les requêtes HTTP en cours** → un test qui déclenche une requête à laquelle il répondra plus tard reste bloqué. Pour une action qui lance une requête : DOM + `fixture.detectChanges()`, puis `flush`. Une action de soumission d'un Signal Form est asynchrone : laisser la main à la boucle d'événements avant de vérifier le DOM. À ajouter au chapitre tests.
- Une sous-classe de service (ex. `MatPaginatorIntl`) doit porter `@Injectable()` : la métadonnée d'injection n'est pas héritée.
- Fournir `MatPaginatorIntl` dans `app.config.ts` fait entrer paginateur, select, tooltip et form-field dans le **bundle initial** (+ 200 kB) ; le fournir dans les `providers` de la route de la fonctionnalité l'évite.

---

## 11. Limites de cette review

- Les **durées** sont des estimations de formateur (≈ 2 min par slide de TypeScript/Angular, TP calibré pour des débutants), pas des mesures sur un groupe. À ajuster après une première session ; l'énoncé du TP est prévu pour être chronométré étape par étape.
- Les slides ont été lues **dans le dépôt**, pas jouées en séance : l'effet des `transform: scale()` et des animations n'est pas évalué.
- L'interface a été validée par **tests automatisés** (unitaires + E2E dans un vrai Chrome), pas par une recette visuelle manuelle : le contrôle visuel (rendu Material, responsive) reste à faire à l'œil. L'extension de pilotage de navigateur n'était pas utilisable pendant le travail.
- La section Sass n'a été revue que sur le contenu (pas de compilation de chaque exemple).
- Le plan de cours et les chiffres du §6 supposent **7 h/jour** ; avec 6 h/jour, il faut retirer le TP 7 à 9 (fournis) et réduire le bonus à zéro.
