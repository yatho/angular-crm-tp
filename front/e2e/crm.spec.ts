import { expect, Page, test } from '@playwright/test';

const ALICE = { email: 'alice@crm.test', password: 'alice' };

async function signIn(page: Page, { email, password } = ALICE): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Adresse e-mail').fill(email);
  await page.getByLabel('Mot de passe').fill(password);
  await page.getByRole('button', { name: 'Se connecter' }).click();
}

test.describe('Authentication', () => {
  test('sends an anonymous visitor to the login page, remembering where they wanted to go', async ({
    page,
  }) => {
    await page.goto('/consumers');

    await expect(page).toHaveURL(/\/login\?returnUrl=%2Fconsumers$/);
    await expect(page.getByRole('heading', { name: 'Connexion' })).toBeVisible();
    await expect(page).toHaveTitle('Connexion');
  });

  test('explains validation errors before calling the server', async ({ page }) => {
    await page.goto('/login');

    await page.getByRole('button', { name: 'Se connecter' }).click();

    await expect(page.getByText("L'adresse e-mail est obligatoire.")).toBeVisible();
    await expect(page.getByText('Le mot de passe est obligatoire.')).toBeVisible();
  });

  test('rejects a wrong password', async ({ page }) => {
    await signIn(page, { email: ALICE.email, password: 'wrong' });

    await expect(
      page.getByRole('alert').filter({ hasText: 'E-mail ou mot de passe incorrect.' }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('signs in, survives a reload, then signs out', async ({ page }) => {
    await signIn(page);

    await expect(page).toHaveURL(/\/home$/);
    await expect(page.getByRole('heading', { name: 'Bonjour Alice Admin' })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Bonjour Alice Admin' })).toBeVisible();

    await page.getByRole('button', { name: 'Se déconnecter' }).click();
    await expect(page).toHaveURL(/\/login/);
    await page.goto('/consumers');
    await expect(page).toHaveURL(/\/login\?returnUrl=/); // the session is really gone
  });

  test('returns to the requested page after signing in', async ({ page }) => {
    await page.goto('/consumers/new');
    await expect(page).toHaveURL(/returnUrl=%2Fconsumers%2Fnew/);

    await page.getByLabel('Adresse e-mail').fill(ALICE.email);
    await page.getByLabel('Mot de passe').fill(ALICE.password);
    await page.getByRole('button', { name: 'Se connecter' }).click();

    await expect(page).toHaveURL(/\/consumers\/new$/);
  });

  test('signs the user out when the server rejects the token (401)', async ({ page }) => {
    // A token that LOOKS valid to the browser (not expired) but was not signed by our server.
    const payload = Buffer.from(
      JSON.stringify({ sub: '1', exp: Math.floor(Date.now() / 1000) + 3600 }),
    ).toString('base64url');
    const forgedToken = `eyJhbGciOiJIUzI1NiJ9.${payload}.forged-signature`;
    await page.addInitScript((token) => {
      sessionStorage.setItem(
        'crm.session',
        JSON.stringify({ token, user: { id: 1, email: 'alice@crm.test', name: 'Alice Admin' } }),
      );
    }, forgedToken);

    await page.goto('/consumers');

    await expect(page).toHaveURL(/\/login/);
    await expect(
      page.getByText('Votre session a expiré, veuillez vous reconnecter.'),
    ).toBeVisible();
  });
});

test.describe('Consumers', () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
    await expect(page).toHaveURL(/\/home$/);
  });

  test('lists, searches and paginates', async ({ page }) => {
    await page
      .getByRole('navigation', { name: 'Navigation principale' })
      .getByRole('link', { name: 'Clients' })
      .click();
    await expect(page.getByRole('heading', { name: 'Clients' })).toBeVisible();

    const rows = page.locator('tr[mat-row]');
    await expect(rows).toHaveCount(10);
    await expect(page.locator('.mat-mdc-paginator-range-label')).toContainText('1 – 10 sur');

    await page.getByRole('button', { name: 'Page suivante' }).click();
    await expect(page.locator('.mat-mdc-paginator-range-label')).toContainText('11 – 20 sur');

    await page.getByLabel(/Rechercher/).fill('zzzz-no-such-person');
    await expect(page.getByText('Aucun client ne correspond à votre recherche.')).toBeVisible();

    await page.getByLabel(/Rechercher/).fill('');
    await expect(rows).toHaveCount(10);
    await expect(page.locator('.mat-mdc-paginator-range-label')).toContainText('1 – 10 sur'); // back to page 1
  });

  test('creates, edits then deletes a consumer', async ({ page }) => {
    const unique = `E2e${Date.now()}`;

    // --- Create ---------------------------------------------------------------------------
    await page.goto('/consumers');
    await page.getByRole('link', { name: 'Ajouter un client' }).click();
    await expect(page.getByRole('heading', { name: 'Nouveau client' })).toBeVisible();
    await expect(page.getByLabel('Prénom')).toBeFocused();

    await page.getByRole('button', { name: 'Enregistrer' }).click(); // empty form: nothing is sent
    await expect(page.getByText('Le prénom est obligatoire.')).toBeVisible();
    await expect(page.getByText('La civilité est obligatoire.')).toBeVisible();

    await page.getByRole('radio', { name: 'Mme' }).check();
    await page.getByLabel('Prénom').fill('Grace');
    await page.getByLabel('Nom', { exact: true }).fill(unique);
    await page.getByLabel('Adresse e-mail').fill('grace@example.test');
    await page.getByLabel(/Téléphone/).fill('0123456789');
    await page.getByRole('button', { name: 'Enregistrer' }).click();

    await expect(page).toHaveURL(/\/consumers$/);
    await expect(page.getByText('Client créé.')).toBeVisible();

    // --- Find it ----------------------------------------------------------------------------
    await page.getByLabel(/Rechercher/).fill(unique);
    const rows = page.locator('tr[mat-row]');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText(`Mme Grace ${unique}`);
    await expect(rows.first()).toContainText('01 23 45 67 89'); // phone pipe

    // --- Edit -------------------------------------------------------------------------------
    await page.getByRole('link', { name: `Modifier Grace ${unique}` }).click();
    await expect(page.getByRole('heading', { name: 'Modifier le client' })).toBeVisible();
    await expect(page.getByLabel('Nom', { exact: true })).toHaveValue(unique);
    await page.getByLabel('Prénom').fill('Grace Brewster');
    await page.getByRole('button', { name: 'Enregistrer' }).click();

    await expect(page).toHaveURL(/\/consumers$/);
    await page.getByLabel(/Rechercher/).fill(unique);
    await expect(rows).toHaveCount(1); // edited, NOT duplicated
    await expect(rows.first()).toContainText(`Grace Brewster ${unique}`);

    // --- Delete -----------------------------------------------------------------------------
    await page.getByRole('button', { name: `Supprimer Grace Brewster ${unique}` }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('sera définitivement supprimé');
    await dialog.getByRole('button', { name: 'Annuler' }).click();
    await expect(rows).toHaveCount(1); // cancelled: still there

    await page.getByRole('button', { name: `Supprimer Grace Brewster ${unique}` }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Supprimer' }).click();
    await expect(page.getByText('Client supprimé.')).toBeVisible();
    await expect(page.getByText('Aucun client ne correspond à votre recherche.')).toBeVisible();
  });

  test('shows the validation error returned by the server on the right field', async ({ page }) => {
    await page.goto('/consumers/new');
    await page.getByRole('radio', { name: 'M.' }).check();
    await page.getByLabel('Prénom').fill('Alan');
    await page.getByLabel('Nom', { exact: true }).fill('Turing');
    await page.getByLabel('Adresse e-mail').fill('alan@example.test');

    // Make the server refuse the e-mail even though the browser-side validation accepts it.
    await page.route('**/api/consumers', async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({
            message: 'Validation failed',
            errors: { email: 'Cette adresse est déjà utilisée.' },
          }),
        });
      } else {
        await route.continue();
      }
    });
    await page.getByRole('button', { name: 'Enregistrer' }).click();

    await expect(page.getByText('Cette adresse est déjà utilisée.')).toBeVisible();
    await expect(page).toHaveURL(/\/consumers\/new$/);
  });

  test('says so when a consumer does not exist', async ({ page }) => {
    await page.goto('/consumers/987654321');

    await expect(page.getByRole('alert')).toContainText("Ce client n'existe pas.");
  });

  test('shows a friendly page for an unknown URL', async ({ page }) => {
    await page.goto('/nothing-here');

    await expect(page.getByRole('heading', { name: 'Page introuvable' })).toBeVisible();
    await page.getByRole('link', { name: "Retour à l'accueil" }).click();
    await expect(page).toHaveURL(/\/home$/);
  });
});
