# TP — Construire un mini CRM avec Angular 22

> **Public** : stagiaires de la formation Angular débutant (4 jours). **Durée** : ≈ 15 h au complet, **≈ 11,5 h en parcours allégé** (voir plus bas).
> **Solution de référence** : dossier [`front/`](../front) — à ouvrir *après* avoir cherché, pas avant.

## Le projet en une phrase

Une application de gestion de clients : on se **connecte**, on **liste** les clients (recherche + pagination), on en **crée**, on en **modifie** et on en **supprime**. L'API est fournie (`back/`).

## Comment travailler

1. **Une étape = un objectif visible dans le navigateur.** Ne passez à la suivante que si tous les *critères d'acceptation* sont cochés.
2. **Cherchez dans l'ordre** : slides → documentation officielle ([angular.dev](https://angular.dev), [material.angular.dev](https://material.angular.dev)) → les **indices** de l'étape (dépliez-les un par un) → le formateur → la solution.
3. **Committez à la fin de chaque étape** (`git commit`) : vous pourrez revenir en arrière.
4. Lisez les messages d'erreur **en entier**, dans le terminal *et* dans la console du navigateur. Angular dit en général ce qui manque.

### Règles de qualité (valables pour toutes les étapes)

| Règle | Pourquoi |
|---|---|
| Composants **standalone**, `inject()` pour l'injection | c'est le style actuel ; vous lirez l'ancien (constructeur) en entreprise |
| Aucun `any` ; `strict` activé | le compilateur est votre premier relecteur |
| État de composant = **signals** (`signal`, `computed`) | lisible, performant, compatible zoneless |
| Pas d'`subscribe()` sans `takeUntilDestroyed` / `async` / `toSignal` | évite les fuites mémoire |
| `@if` / `@for` avec `track` | `@for` sans `track` ne compile pas ; `track` sur un identifiant stable |
| Aucune URL d'API en dur dans un composant | une seule source de vérité : `API_BASE_URL` |
| Chaque donnée distante a **3 états** : chargement, erreur, vide | une application sans ces états paraît cassée |
| Libellés d'interface en français, code et commentaires en anglais | convention de ce projet |
| Formulaires accessibles : un `<label>` par champ, erreurs lues par les lecteurs d'écran | l'accessibilité n'est pas optionnelle |

## Prérequis techniques

- Node ≥ 24.15 (ou ≥ 22.22.3, ou ≥ 26) et npm ≥ 11 → `node -v`
- Un éditeur avec le support TypeScript et Angular (VS Code + extension *Angular Language Service*)
- L'API qui tourne : `cd back && npm install && npm start` → `http://localhost:3000/health` répond `{"status":"ok"}`
- Comptes : `alice@crm.test` / `alice` ; `bob@crm.test` / `bob`

## Vue d'ensemble

| # | Étape | Durée | Notions principales |
|---|---|---|---|
| 1 | Création du projet | 0,5 h | CLI, structure d'un projet, scripts |
| 2 | Squelette de l'application et thème | 1 h | composant racine, `routerLink`, Material, SCSS |
| 3 | Page de connexion | 2 h | **Signal Forms**, validation, `input()`, état de soumission |
| 4 | Authentification, routes et guard | 2 h | service + `signal`, `@Service`, routes lazy, `CanActivateFn` |
| 5 | Appels HTTP : interceptors et proxy | 1,5 h | `HttpClient`, `InjectionToken`, `HttpInterceptorFn` |
| 6 | Liste des clients et recherche | 2 h | `httpResource`, `computed`, `debounce`, pipes |
| 7 | Pagination et états d'écran | 1 h | `linkedSignal`, `MatPaginator`, en-têtes HTTP |
| 8 | Création et modification | 2 h | Signal Forms avancés, paramètres de route, erreurs serveur |
| 9 | Suppression avec confirmation | 0,75 h | `MatDialog`, `takeUntilDestroyed`, `resource.reload()` |
| 10 | Tests unitaires | 1,5 h | Vitest, `TestBed`, `HttpTestingController` |
| 11 | Qualité : lint, build, E2E | 1 h | ESLint, budgets, Playwright |
| ★ | Bonus | libre | Reactive Forms typés, `@defer`, `canDeactivate`, i18n |

### Parcours allégé (≈ 11,5 h)

Si le temps manque, le formateur fournit un **starter** (étapes 1–2 faites : projet + squelette + thème) et :

| Étape | En parcours allégé |
|---|---|
| 1, 2 | fournies (starter) |
| 5 | seul l'interceptor d'authentification est à écrire, l'interceptor d'erreurs est fourni |
| 9 | la boîte de dialogue `ConfirmDialog` est fournie : on écrit seulement la suppression |
| 10 | 3 tests au choix (guard, pipe, un composant) |
| 11 | démonstration par le formateur |

Durées : 2 + 2 + 1 + 2 + 1 + 2 + 0,5 + 0,75 + 0,25 (étapes 3, 4, 5, 6, 7, 8, 9, 10, 11) = **11,5 h**.

---

## Étape 1 — Création du projet (0,5 h)

**Objectif** : un projet Angular 22 qui démarre et affiche la page par défaut.

**Slides** : `angular.md` → *Creating an Angular project*, *Start an Angular project*, *Bootstrapping HTML*.

**À faire**

1. Créer le projet, **hors** du dossier de l'API :
   ```bash
   npx @angular/cli@22 new crm --style=scss --prefix=crm --routing --ssr=false --skip-git --package-manager=npm
   cd crm && npm start
   ```
   Laissez les autres options à leur valeur par défaut (zoneless, Vitest, noms de fichiers « 2025 »).
2. Ajouter Angular Material (`ng add @angular/material`, thème **Material 3**) et le linter (`ng add angular-eslint`).
3. Ouvrir et **expliquer à votre voisin** : `src/main.ts`, `src/app/app.config.ts`, `src/app/app.ts`, `angular.json`, `tsconfig.json`.
4. Dans `tsconfig.json`, activer `"noUncheckedIndexedAccess": true` en plus des options `strict` déjà présentes.
5. Dans `src/index.html`, passer la langue de la page en français (`lang="fr"`) et mettre un titre.

**Critères d'acceptation**
- [ ] `npm start` affiche la page par défaut sur `http://localhost:4200`
- [ ] `npm test -- --watch=false` passe ; `npm run lint` passe
- [ ] Vous savez dire à quoi servent `app.config.ts` et `angular.json`

<details><summary>Indice 1</summary>

Le dossier `src/app` ne contient pas de `NgModule` : tout est *standalone*. Le composant racine est dans `app.ts` (classe `App`, sélecteur `crm-root`).
</details>

**Piège** : `ng new` refuse de s'exécuter dans un dossier qui est déjà un espace de travail Angular. Placez-vous au-dessus.

---

## Étape 2 — Squelette de l'application et thème (1 h)

**Objectif** : une barre d'outils avec le nom de l'application, un menu, une zone de contenu centrale et un thème Material cohérent.

**Slides** : *Core Angular Concepts*, *The binding: View-component interaction*, *Integration of an external module*.

**À faire**

1. Dans `app.html` : `<mat-toolbar>` avec le titre « CRM », un `<nav>` avec deux liens (« Accueil », « Clients », *non cliquables pour l'instant*), et `<main>` contenant `<router-outlet />`.
2. Créer `src/styles/_layout.scss` avec un **mixin** `page` (largeur maximale, marges) et l'utiliser dans les styles de composant. Pour pouvoir écrire `@use 'layout'` (sans chemin relatif), déclarer `stylePreprocessorOptions.includePaths: ['src/styles']` dans `angular.json`.
3. Définir le thème Material (couleurs, typographie) dans `src/styles.scss` avec `mat.theme(...)`.
4. Rendre la navigation **accessible** : `aria-label` sur `<nav>`, lien d'évitement « Aller au contenu principal » en tout début de page, `tabindex="-1"` sur `<main>`.

**Critères d'acceptation**
- [ ] La barre d'outils et le menu s'affichent ; le thème est appliqué aux boutons Material
- [ ] Au clavier (Tab), le premier élément atteint est le lien d'évitement ; Entrée place le focus dans `<main>`
- [ ] Aucun style de composant ne « fuit » vers les autres (essayez : une règle `h1` dans `app.scss` ne change que `app`)

<details><summary>Indice 1</summary>

Les composants Material s'importent un par un dans le tableau `imports` du composant qui les utilise (`MatToolbar`, `MatButton`…).
</details>
<details><summary>Indice 2</summary>

Un bouton Material rempli s'écrit `<button matButton="filled">`, un bouton-icône `<button matIconButton aria-label="…"><mat-icon>…</mat-icon></button>`.
</details>

**Pièges**
- Un bouton qui n'a qu'une icône **doit** avoir un `aria-label`, sinon un lecteur d'écran lit « bouton ».
- `::ng-deep` et `ViewEncapsulation.None` sont des solutions de dernier recours : préférez les *custom properties* CSS que Material expose.

---

## Étape 3 — Page de connexion avec Signal Forms (2 h)

**Objectif** : un formulaire e-mail + mot de passe validé côté navigateur, avec messages d'erreur clairs. L'appel au serveur viendra à l'étape 4.

**Slides** : *The forms*, *Practice*, tout le bloc *Signal forms* (`angular.md` ≈ l. 3209–3640), *Writing a test for the login component*.

**À faire**

1. Générer le composant : `ng generate component features/auth/login`.
2. Créer le **modèle** du formulaire : `signal({ email: '', password: '' })` — le modèle est la seule source de vérité.
3. Créer le formulaire avec `form(modèle, schéma)` ; règles : e-mail obligatoire **et** valide, mot de passe obligatoire. Chaque règle a un **message en français**.
4. Brancher chaque champ avec `[formField]="loginForm.email"` et afficher les erreurs sous le champ (`<mat-error>`).
5. Soumettre avec `[formRoot]="loginForm"` sur `<form>` et `submission: { action }` : l'action n'est exécutée que si le formulaire est valide. Pour l'instant, faites-lui simplement écrire dans la console.
6. Pendant la soumission, désactiver le bouton et afficher « Connexion… » (`loginForm().submitting()`).
7. Donner le focus au champ e-mail à l'ouverture, avec une **directive d'attribut** `crmAutofocus` (`ng generate directive shared/autofocus`) — utilisez `afterNextRender`.
8. Ajouter une route `/login` (titre « Connexion », chargée à la demande, `loadComponent`).

**Critères d'acceptation**
- [ ] Un clic sur « Se connecter » avec le formulaire vide affiche *deux* messages d'erreur et n'appelle pas l'action
- [ ] Une adresse sans `@` affiche « Cette adresse e-mail n'est pas valide. »
- [ ] Les messages sont associés à leur champ (un lecteur d'écran les annonce)
- [ ] Le focus est dans le champ e-mail dès l'ouverture de la page
- [ ] Aucun `any`, aucun `as` dans le composant

<details><summary>Indice 1 — structure</summary>

```ts
private readonly model = signal<Credentials>({ email: '', password: '' });
protected readonly loginForm = form(this.model, (path) => {
  required(path.email, { message: '…' });
  // …
}, { submission: { action: () => this.signIn() } });
```
Les fonctions `form`, `required`, `email`, `FormField`, `FormRoot` viennent de `@angular/forms/signals`.
</details>
<details><summary>Indice 2 — afficher les erreurs</summary>

`loginForm.email().errors()` renvoie un tableau d'erreurs `{ kind, message }`. Bouclez dessus avec `@for (error of … ; track error.kind)`.
Les erreurs ne sont visibles qu'une fois le champ « touché » : c'est géré par le champ Material.
</details>
<details><summary>Indice 3 — l'action de soumission</summary>

L'action peut être `async` ; elle retourne `undefined` en cas de succès, ou une erreur `{ kind, message }` à afficher en haut du formulaire. Nous nous en servirons à l'étape 4.
</details>

**Pièges**
- Ne copiez pas la valeur du modèle dans une variable locale : lisez toujours `this.model()`.
- Dans le gabarit, `loginForm.email` (le **champ**) n'est pas `loginForm.email()` (son **état**) : le premier se passe à `[formField]`, le second se lit.
- Dans un projet plus ancien, ce même écran serait un `FormGroup` avec `formControlName` : c'est le **bonus A**.

---

## Étape 4 — Authentification, routes et guard (2 h)

**Objectif** : se connecter pour de vrai, retenir l'utilisateur, protéger les pages et pouvoir se déconnecter.

**Slides** : *Service and injection*, *First Service `Authentication`*, *Navigation*, *Signals*, *Observable*.

**À faire**

1. Créer les types dans `core/auth/auth.models.ts` : `Credentials`, `User`, `AuthResponse` (`{ token, user }`).
2. Créer le service `Authentication` (`ng generate service core/auth/authentication`) :
   - état : `user` et `token` en **signals**, `isAuthenticated` en `computed` ;
   - `login(credentials)` → `Observable<User>` : appelle `POST /api/auth/login`, mémorise le résultat avec `tap` ;
   - `logout()` ;
   - la session survit à un rechargement de page : stockage dans `sessionStorage`, relu **en vérifiant la forme des données** (le stockage n'est pas fiable) et en rejetant un jeton expiré.
3. Écrire un utilitaire `readTokenExpiry(token)` qui lit la date d'expiration du JWT (base64url → JSON → `exp`).
4. Créer `authGuard: CanActivateFn` : s'il n'y a pas de session valide, retourner un **`UrlTree`** vers `/login?returnUrl=…` (jamais `false` : l'utilisateur ne saurait pas pourquoi rien ne se passe).
5. Mettre à jour le composant de connexion : en cas de succès, naviguer vers `returnUrl` — uniquement si c'est un chemin interne (`/…` et pas `//…`) —, sinon vers `/home`. En cas d'échec 401, afficher « E-mail ou mot de passe incorrect. » ; pour toute autre erreur, un message générique.
6. Routes (`app.routes.ts`) : `login` (publique), puis une route parente **sans chemin** protégée par `canActivate: [authGuard]` contenant `home` et `consumers` (lazy, `loadChildren`), la redirection de `''` vers `home`, et `**` vers une page « Page introuvable ». Chaque route a un `title`.
7. Activer `withComponentInputBinding()` dans `provideRouter` : le paramètre `returnUrl` arrive alors dans un `input()` du composant.
8. Dans `app.html`, n'afficher le menu, le nom de l'utilisateur et le bouton « Se déconnecter » **que si l'utilisateur est connecté** (`@if`).

**Critères d'acceptation**
- [ ] Ouvrir `/consumers` sans être connecté redirige vers `/login?returnUrl=%2Fconsumers`, et après connexion vous arrivez sur `/consumers`
- [ ] Mauvais mot de passe : message d'erreur, aucune redirection
- [ ] Recharger la page (F5) ne déconnecte pas ; fermer l'onglet, si
- [ ] Après « Se déconnecter », le bouton « Précédent » du navigateur ne donne pas accès aux pages protégées
- [ ] `/login?returnUrl=https://evil.example` ne redirige **pas** vers ce site
- [ ] Le titre de l'onglet change à chaque page

<details><summary>Indice 1 — service</summary>

```ts
@Service()
export class Authentication {
  private readonly http = inject(HttpClient);
  private readonly session = signal<Session | null>(this.restore());
  readonly user = computed(() => this.session()?.user ?? null);
  readonly isAuthenticated = computed(() => this.session() !== null);
}
```
`@Service()` est nouveau en v22 ; avant, on écrivait `@Injectable({ providedIn: 'root' })` — les deux fonctionnent.
</details>
<details><summary>Indice 2 — le guard</summary>

Un guard fonctionnel est une simple fonction : `export const authGuard: CanActivateFn = (route, state) => { … }`. Vous y avez accès à `inject(Router)` et `router.createUrlTree(['/login'], { queryParams: … })`. `state.url` est l'URL demandée.
</details>
<details><summary>Indice 3 — décoder un JWT</summary>

Un JWT est `en-tête.charge.signature`. La charge est du **base64url** : remplacez `-` par `+` et `_` par `/` avant `atob`, puis `JSON.parse`. `exp` est en **secondes**, `Date.now()` en millisecondes.
</details>

**Pièges**
- Le guard protège la **navigation**, pas les **données** : un utilisateur malveillant peut toujours appeler l'API. C'est pourquoi le serveur vérifie lui aussi le jeton.
- `JSON.parse` retourne `any` : validez ce que vous relisez du `sessionStorage` (type guard) au lieu de faire `as Session`.
- Un `Observable` n'est exécuté qu'au `subscribe`. Dans l'action de soumission, utilisez `firstValueFrom(…)` pour l'attendre avec `await`.

---

## Étape 5 — Appels HTTP : interceptors et proxy (1,5 h)

**Objectif** : l'API n'est plus codée en dur, le jeton part automatiquement, les erreurs communes sont traitées au même endroit.

**Slides** : *Angular HTTP Service* (dont interceptors).

**À faire**

1. **Proxy de développement** : `proxy.conf.json` redirige `/api/*` vers `http://localhost:3000/*` (en retirant le préfixe `/api`) ; le référencer dans `angular.json` (`serve.options.proxyConfig`). Redémarrer `ng serve`.
2. Créer le jeton d'injection `API_BASE_URL` (`new InjectionToken<string>(…, { factory: () => '/api' })`) et l'utiliser dans `Authentication` à la place de `'/api/auth/login'`.
3. `provideHttpClient(withFetch(), withInterceptors([authInterceptor, errorInterceptor]))` dans `app.config.ts`.
4. **`authInterceptor`** : ajoute `Authorization: Bearer <token>` — **uniquement** si l'URL commence par `API_BASE_URL` (ne jamais envoyer votre jeton à un domaine tiers).
5. **`errorInterceptor`** : sur un 401 (hors appel de connexion) → déconnecter, prévenir par une `MatSnackBar`, rediriger vers `/login` ; sur statut 0 ou ≥ 500 → snackbar « serveur injoignable ». Dans tous les cas, **relancer l'erreur** (`throwError`) : les erreurs métier (400, 404) sont l'affaire du composant.

**Critères d'acceptation**
- [ ] Dans l'onglet *Réseau* des outils de développement, la requête de connexion part vers `/api/auth/login` et réussit
- [ ] Les requêtes suivantes portent l'en-tête `Authorization`
- [ ] Un jeton falsifié dans le `sessionStorage` (modifiez-le à la main) ramène à `/login` avec le message de session expirée
- [ ] Arrêter l'API puis cliquer sur « Clients » affiche le message « serveur injoignable » (et pas une page blanche)
- [ ] Un mauvais mot de passe n'affiche **pas** « session expirée » (c'est un 401, mais sur l'appel de connexion)

<details><summary>Indice 1</summary>

Un interceptor fonctionnel : `export const authInterceptor: HttpInterceptorFn = (request, next) => { … return next(request.clone({ setHeaders: { Authorization: … } })); }`. Une requête est **immuable** : on la clone.
</details>
<details><summary>Indice 2</summary>

`catchError((error: unknown) => { … return throwError(() => error); })`. Testez avec `error instanceof HttpErrorResponse` avant de lire `error.status`.
</details>

**Pièges**
- L'ordre dans `withInterceptors([...])` compte : les requêtes les traversent dans cet ordre, les réponses dans l'ordre inverse.
- Un proxy n'existe qu'en développement. En production, c'est le serveur web (ou `API_BASE_URL`) qui fait ce travail.

---

## Étape 6 — Liste des clients et recherche (2 h)

**Objectif** : afficher les clients dans un tableau, filtrables par une zone de recherche, avec les trois états chargement / erreur / vide.

**Slides** : *Resource signal* (tout le bloc, notamment *httpResource* et *resource status*), *Pipes*, *Signals*.

**À faire**

1. Types dans `consumers/consumer.model.ts` : `Consumer` (`id`, `civility: 'M.' | 'Mme'`, `firstname`, `lastname`, `email`, `phone`, `createdAt`, `updatedAt`), `ConsumerInput = Omit<Consumer, 'id' | 'createdAt' | 'updatedAt'>`.
2. Service `ConsumerApi` : `listResource(params)` retourne un **`httpResource`** dont la requête dépend d'un signal : `GET /api/consumers?q=…`. Tant que le signal ne change pas, aucune nouvelle requête ; dès qu'il change, une nouvelle requête part et l'ancienne est annulée.
3. Routes `consumers.routes.ts` : `''` → liste (chargée à la demande, titre « Clients »).
4. Composant `ConsumerList` : tableau `MatTable` (nom complet avec civilité, e-mail, téléphone, date de création, actions).
5. **Pipe** `phone` (`ng generate pipe shared/phone`) : `0123456789` → `01 23 45 67 89`, retourne l'entrée telle quelle si elle ne ressemble pas à un numéro. Une date de création en `DatePipe` (format `'shortDate'` → `15/06/2025` en français), locale française enregistrée dans `app.config.ts` (`registerLocaleData(localeFr)` + `LOCALE_ID`).
6. Zone de recherche : un mini **Signal Form** `{ query: '' }` avec la règle `debounce(path.query, 300)` — la valeur n'atteint le modèle que 300 ms après la dernière frappe.
7. États d'écran : `MatProgressBar` pendant le chargement, message + bouton « Réessayer » (`resource.reload()`) en cas d'erreur, « Aucun client ne correspond à votre recherche. » quand la liste est vide.

**Critères d'acceptation**
- [ ] Les 10 premiers clients s'affichent ; le téléphone est groupé par deux, la date est au format français
- [ ] Taper « mar » ne déclenche **qu'une** requête (onglet *Réseau*), 300 ms après la dernière touche
- [ ] Arrêter l'API : un message d'erreur + « Réessayer » apparaît ; relancer l'API puis cliquer sur « Réessayer » recharge la liste
- [ ] Une recherche sans résultat affiche le message « Aucun client… » (et pas un tableau vide)
- [ ] Le champ de recherche a un `<mat-label>` ; chaque bouton-icône a un `aria-label` précis (« Modifier Ada Lovelace »)

<details><summary>Indice 1 — httpResource</summary>

```ts
listResource(params: () => ConsumerListParams) {
  return httpResource<Consumer[]>(() => {
    const { query, page, pageSize } = params();
    return { url: `${this.baseUrl}`, params: { q: query, _page: page, _limit: pageSize } };
  });
}
```
La fonction passée à `httpResource` est **réactive** : tout signal lu dedans devient une dépendance. Elle doit être appelée dans un contexte d'injection (un initialiseur de champ de composant convient).
</details>
<details><summary>Indice 2 — états</summary>

`consumers.isLoading()`, `consumers.error()`, `consumers.hasValue()`, `consumers.value()`. **Attention** : `value()` **lève une exception** quand la ressource est en erreur. Testez `hasValue()` d'abord.
</details>
<details><summary>Indice 3 — debounce</summary>

`form(model, (path) => { debounce(path.query, 300); })`. Le champ HTML est branché comme à l'étape 3 avec `[formField]="searchForm.query"`.
</details>

**Pièges**
- `httpResource` sert à **lire**. Pour créer, modifier ou supprimer, on garde `HttpClient` (étapes 8–9).
- N'écrivez jamais un `subscribe` à la main pour afficher une liste : la ressource le fait pour vous, annulation comprise.

---

## Étape 7 — Pagination et états d'écran (1 h)

**Objectif** : naviguer dans les 200 clients sans que le tableau « clignote » à chaque page.

**Slides** : *Signals* (`linkedSignal`), *Resource signal - resource status*.

**À faire**

1. Ajouter `MatPaginator` (`pageSizeOptions = [10, 25, 50]`). Le **nombre total** de clients est dans l'en-tête de réponse `X-Total-Count` (`resource.headers()`).
2. État de pagination en signals : `pageSize` (`signal`), `page` (**`linkedSignal`** qui revient à 1 quand la recherche change).
3. Pendant le chargement d'une page, **garder les lignes et le total précédents** à l'écran (avec la barre de progression) plutôt que de vider le tableau : un `linkedSignal` qui retombe sur sa valeur précédente tant que la ressource n'a pas de valeur.
4. Traduire le paginateur en français (sous-classe de `MatPaginatorIntl`, fournie **au niveau des routes** de la fonctionnalité — pas dans `app.config.ts`, sinon le paginateur entre dans le bundle initial).

**Critères d'acceptation**
- [ ] « 1 – 10 sur 200 », « Page suivante », « Éléments par page » sont en français
- [ ] Changer de page ne fait pas disparaître le tableau ; le total ne retombe pas à 0
- [ ] Taper une recherche depuis la page 5 ramène à la page 1
- [ ] `npm run build` : le bundle **initial** reste sous le budget (`angular.json`)

<details><summary>Indice 1</summary>

`consumers.headers()?.get('X-Total-Count')` — c'est une chaîne ou `null`/`undefined` tant que la réponse n'est pas arrivée.
</details>
<details><summary>Indice 2 — linkedSignal</summary>

```ts
const page = linkedSignal({ source: this.query, computation: () => 1 });
const rows = linkedSignal<Consumer[] | undefined, Consumer[]>({
  source: () => (this.consumers.hasValue() ? this.consumers.value() : undefined),
  computation: (value, previous) => value ?? previous?.value ?? [],
});
```
</details>

**Pièges**
- Un `linkedSignal` est un signal **modifiable** (`page.set(3)`) qui se **réinitialise** quand sa source change. Un `computed` n'est pas modifiable.
- Le serveur numérote les pages à partir de **1** ; `MatPaginator` à partir de **0**.

---

## Étape 8 — Création et modification (2 h)

**Objectif** : un seul formulaire pour créer et modifier un client, avec validation côté navigateur **et** affichage des erreurs renvoyées par le serveur.

**Slides** : *Signal forms* (*validation*, *errors*, *submit data*, *Real example*), *Navigation* (paramètres de route).

**À faire**

1. Routes : `new` et `:id` (lazy, titres « Nouveau client » / « Modifier le client »). **`new` avant `:id`**, sinon « new » serait pris pour un identifiant.
2. Dans `ConsumerApi` : `byIdResource(id)` (`httpResource` **inactif tant que `id()` vaut `undefined`** : si la requête retourne `undefined`, aucun appel n'est fait), `create(input)`, `update(id, input)`.
3. Composant `ConsumerForm` :
   - `id = input<string>()` (le paramètre de route `:id` arrive dedans grâce à `withComponentInputBinding()`) ;
   - le modèle du formulaire est un `linkedSignal` : vide en création, recopie du client chargé en modification ;
   - règles : civilité obligatoire (boutons radio `M.` / `Mme`), prénom et nom obligatoires et ≥ 2 caractères, e-mail obligatoire et valide, téléphone **facultatif** mais, s'il est saisi, 10 chiffres (`pattern`, espaces et points tolérés).
4. Soumission : `create` si pas d'`id`, sinon `update` (**PUT**). Succès → message `MatSnackBar` puis retour à la liste. Le corps envoyé ne contient **ni `id` ni `createdAt`**.
5. Erreurs serveur : un `400` du type `{ message, errors: { email: '…' } }` doit s'afficher **sous le champ concerné** (retournez des erreurs avec `fieldTree: form.email`). Un `404` en chargement → « Ce client n'existe pas. » sans bouton « Réessayer » ; une autre erreur → message + « Réessayer ».
6. Focus sur le premier champ à l'ouverture. Liens « Annuler » vers la liste. Branchez les liens « Ajouter un client » et « Modifier … » de la liste.

**Critères d'acceptation**
- [ ] « Enregistrer » sur un formulaire vide affiche les erreurs de **tous** les champs obligatoires, rien n'est envoyé
- [ ] Création : le client apparaît dans la liste (cherchez-le) ; **un** seul client est créé, même si l'on clique deux fois vite
- [ ] Modification : les champs sont pré-remplis ; après enregistrement il n'y a **pas de doublon** et la date de création **n'a pas changé** (vérifiez dans la réponse du `PUT`)
- [ ] `/consumers/999999` affiche « Ce client n'existe pas. »
- [ ] Une erreur serveur de validation est affichée à côté du bon champ (provoquez-la avec une adresse mal formée contournant la validation du navigateur, ex. avec les outils de développement)
- [ ] Le formulaire est utilisable entièrement au clavier

<details><summary>Indice 1 — un modèle qui suit le serveur</summary>

```ts
private readonly model = linkedSignal<ConsumerFormModel>(() => {
  const loaded = this.consumer.hasValue() ? this.consumer.value() : undefined;
  return loaded ? toModel(loaded) : emptyModel();
});
```
Rappel : `value()` lève une exception si la ressource est en erreur → `hasValue()`.
</details>
<details><summary>Indice 2 — la civilité vide</summary>

« Aucune civilité choisie » est un état réel du formulaire, mais pas une valeur valide de `Consumer`. Typez le modèle `civility: 'M.' | 'Mme' | ''` et reconvertissez en `ConsumerInput` à l'envoi (retournez `null` si vide — la règle `required` l'empêche déjà, mais TypeScript ne le sait pas).
</details>
<details><summary>Indice 3 — erreurs serveur par champ</summary>

Une action de soumission peut retourner un **tableau** d'erreurs : `[{ kind: 'server', message, fieldTree: form.email }]`. Elles s'affichent comme n'importe quelle erreur de champ.
</details>

**Pièges**
- **Bug classique de l'ancienne version du TP** : en modification, l'application envoyait un `POST` (création) au lieu d'un `PUT`. Vérifiez la méthode dans l'onglet *Réseau*.
- Une `fieldTree` pointe sur un **champ du formulaire**, pas sur une propriété du modèle : `form.email`, pas `model().email`.
- Un client sans téléphone est valide : `pattern` accepte la chaîne vide.

---

## Étape 9 — Suppression avec confirmation (0,75 h)

**Objectif** : supprimer un client après confirmation, sans jamais laisser la liste dans un état incohérent.

**Slides** : *Reusable component*, *Observable*.

**À faire**

1. Composant `ConfirmDialog` (réutilisable : titre, message, libellé du bouton de confirmation en `data`). Le bouton de confirmation a le focus initial (`cdkFocusInitial`).
2. Dans `ConsumerApi` : `delete(id)` (`HttpClient`).
3. Dans la liste : clic sur la corbeille → dialogue → si confirmé, `DELETE` → snackbar « Client supprimé. » → rechargement de la liste. Enchaînez avec `afterClosed().pipe(filter(…), switchMap(…), takeUntilDestroyed(...))`.
4. Cas limites : supprimer **la seule ligne de la dernière page** → revenir à la page précédente (sinon page vide). Réponse `404` (déjà supprimé ailleurs) → message « Ce client n'existe plus » et rechargement.

**Critères d'acceptation**
- [ ] « Annuler » ne supprime rien et ne fait aucune requête
- [ ] Après suppression, la ligne a disparu et le total a diminué de 1
- [ ] Sur la dernière page avec une seule ligne : suppression → on se retrouve sur la page précédente, pas sur une page vide
- [ ] Aucune fuite : quittez la page pendant que le dialogue est ouvert, aucune erreur en console

<details><summary>Indice 1</summary>

`this.dialog.open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, { data })` retourne un `MatDialogRef` ; `.afterClosed()` est un `Observable<boolean | undefined>`.
</details>
<details><summary>Indice 2</summary>

`inject(DestroyRef)` puis `takeUntilDestroyed(this.destroyRef)` : à utiliser **hors** du constructeur, il faut lui passer le `DestroyRef`.
</details>

**Piège** : après un `DELETE`, `consumers.reload()` relance la requête **courante**. Si la page courante n'existe plus, le serveur renvoie une liste vide.

---

## Étape 10 — Tests unitaires (1,5 h)

**Objectif** : des tests qui échouent quand le code est faux, lisibles, rapides.

**Slides** : *Testing*, *TestBed*, *Writing a test for the login component*.

**À faire** (au minimum 6 tests au choix, dont ceux marqués ★)

| Cible | Idées de tests |
|---|---|
| `PhonePipe` ★ | numéro valide, déjà groupé, trop court, vide |
| `authGuard` ★ | connecté → `true` ; non connecté → `UrlTree` avec `returnUrl` |
| `authInterceptor` | en-tête ajouté sur `/api/…`, **absent** sur un domaine tiers |
| `errorInterceptor` | 401 → déconnexion + redirection ; 401 de `/auth/login` → rien ; 500 → snackbar |
| `Authentication` | connexion mémorise l'utilisateur ; jeton expiré rejeté au démarrage |
| `Login` ★ | formulaire vide → erreurs affichées, pas d'appel HTTP ; mauvais mot de passe → message |
| `ConsumerForm` | création → `POST` ; modification → `PUT` **sans** `id`/`createdAt` |
| `ConsumerList` | 3 états ; suppression ; changement de page |

Outils : `TestBed`, `provideHttpClientTesting()` + `HttpTestingController` (`expectOne`, `flush`, `verify`), `provideRouter([])`, les *harnesses* Material (`MatInputHarness`…), `vi.fn()` / `vi.spyOn()`.

**Critères d'acceptation**
- [ ] `npm run test:ci` est vert
- [ ] Chaque test a un nom qui décrit **le comportement** (« signs out and goes back to the login page on a 401 »)
- [ ] `afterEach(() => http.verify())` : aucun test ne laisse de requête « oubliée »
- [ ] En cassant volontairement le code (ex. renvoyer `true` dans le guard), au moins un test échoue

<details><summary>Indice 1 — tester un guard</summary>

`TestBed.runInInjectionContext(() => authGuard(route, state))` : un guard fonctionnel utilise `inject()`, il lui faut un contexte d'injection.
</details>
<details><summary>Indice 2 — requêtes et stabilité</summary>

`await fixture.whenStable()` **attend aussi les requêtes HTTP en cours**. Si votre test déclenche une requête à laquelle il ne répondra que *plus tard* (`flush`), il restera bloqué. Dans ce cas : `fixture.detectChanges()` seul, puis `flush`, puis `await fixture.whenStable()`.
</details>
<details><summary>Indice 3 — soumission asynchrone</summary>

L'action d'un Signal Form est asynchrone : après un clic, laissez la main à la boucle d'événements (`await new Promise(r => setTimeout(r))`) avant de vérifier le DOM.
</details>

**Piège** : un test qui passe sans jamais pouvoir échouer ne sert à rien. Vérifiez toujours qu'il échoue quand le code est cassé.

---

## Étape 11 — Qualité : lint, build, E2E (1 h)

**Objectif** : prouver que l'application est livrable.

**Slides** : *Functional tests*.

**À faire**

1. `npm run lint` : zéro erreur, zéro avertissement. Ajouter les scripts `format`, `test:ci`, `e2e`.
2. `npm run build` : zéro erreur, zéro avertissement. Lire le tableau des tailles. Ouvrir `dist/` : repérez les **fichiers `chunk-*.js`** générés par le chargement différé (un par route lazy).
3. Installer Playwright (`npm i -D @playwright/test`, `npx playwright install chromium`) et écrire **un parcours** dans `e2e/` : connexion → création d'un client → recherche → suppression. Un test E2E vérifie le **parcours utilisateur** (front *et* API réels), pas le détail des composants.
4. Lancer l'application, ouvrir *Lighthouse* (Chrome) et relever les scores *Accessibility* et *Best practices*.

**Critères d'acceptation**
- [ ] `lint`, `build`, `test:ci`, `e2e` passent d'affilée sur une copie propre du dépôt
- [ ] Vous savez expliquer pourquoi le bundle initial est plus petit grâce au `loadChildren`
- [ ] Score Lighthouse *Accessibility* ≥ 95

<details><summary>Indice</summary>

Cherchez les éléments par **rôle accessible** (`page.getByRole('button', { name: 'Se connecter' })`) et par `label` (`getByLabel`), jamais par classe CSS : si un test E2E est facile à écrire, c'est que l'application est accessible.
</details>

---

## ★ Bonus (pour ceux qui ont fini)

**A — Reactive Forms typés (≈ 1 h, *très utile en entreprise*).** Refaites la page de connexion avec `FormGroup<{ email: FormControl<string>, password: FormControl<string> }>` / `NonNullableFormBuilder`, `Validators`, `formControlName`. Comparez : combien de lignes ? Où se trouve la source de vérité ? Pourquoi `FormControl<string>` et non `FormControl<string | null>` ?

**B — `canDeactivate` (≈ 1 h).** Si le formulaire a des modifications non enregistrées, demandez confirmation avant de quitter la page (`CanDeactivateFn`, réutilisez `ConfirmDialog`).

**C — `@defer` (≈ 0,5 h).** Ajoutez à la page d'accueil un bloc « 5 derniers clients créés » (`httpResource`, tri côté client) et chargez-le avec `@defer (on viewport)`, un `@placeholder` et un `@loading`.

**D — Détail en lecture seule (≈ 1 h).** Page `/consumers/:id/view` avec un `resource()` (non HTTP) qui enchaîne deux appels ; `ng-content` pour une carte réutilisable.

**E — Internationalisation (≈ 1,5 h).** `@angular/localize`, attribut `i18n`, extraction `ng extract-i18n`, build en anglais.

---

## Définition de « terminé » pour tout le TP

- [ ] `npm run lint`, `npm run build`, `npm run test:ci`, `npm run e2e` : tout est vert
- [ ] Aucun `any`, aucun `as` injustifié, aucun `subscribe` sans nettoyage
- [ ] Les trois états (chargement, erreur, vide) existent partout où l'on charge des données
- [ ] Une session expirée ramène à la connexion avec un message clair (testez avec `TOKEN_TTL=30s npm start` côté API)
- [ ] Parcours complet réalisable **au clavier seul**
- [ ] Vous pouvez expliquer à un collègue, sans notes : le cycle de vie d'un `httpResource`, la différence entre `computed` et `linkedSignal`, pourquoi le guard ne suffit pas à sécuriser les données.
