import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { provideRouter, Router } from '@angular/router';
import { fakeJwt, fakeUser } from '../../../../testing/fakes';
import { Login } from './login';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  let loader: HarnessLoader;
  let http: HttpTestingController;
  let navigateByUrl: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    navigateByUrl = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(Login);
    loader = TestbedHarnessEnvironment.loader(fixture);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  const fill = async (email: string, password: string) => {
    await (
      await loader.getHarness(MatInputHarness.with({ selector: '[type=email]' }))
    ).setValue(email);
    await (
      await loader.getHarness(MatInputHarness.with({ selector: '[type=password]' }))
    ).setValue(password);
  };

  const submit = async () => {
    await (await loader.getHarness(MatButtonHarness.with({ text: /Se connecter/ }))).click();
  };

  /**
   * `form submit` runs an async action: after answering the HTTP request, let the pending promises
   * (action result, error propagation) complete, then let Angular render.
   */
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };

  const errorTexts = (): string[] =>
    Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('mat-error, .form-error')).map(
      (e) => e.textContent.trim(),
    );

  it('focuses the e-mail field on load', () => {
    expect(document.activeElement).toBe(fixture.nativeElement.querySelector('[type=email]'));
  });

  it('blocks submission and explains why when the form is empty', async () => {
    await submit();

    http.expectNone('/api/auth/login');
    expect(errorTexts()).toEqual([
      "L'adresse e-mail est obligatoire.",
      'Le mot de passe est obligatoire.',
    ]);
  });

  it('rejects a malformed e-mail address', async () => {
    await fill('not-an-email', 'secret');
    await submit();

    http.expectNone('/api/auth/login');
    expect(errorTexts()).toEqual(["Cette adresse e-mail n'est pas valide."]);
  });

  it('signs in then goes to the home page by default', async () => {
    await fill('alice@crm.test', 'alice');
    await submit();

    const request = http.expectOne('/api/auth/login');
    expect(request.request.body).toEqual({ email: 'alice@crm.test', password: 'alice' });
    request.flush({ token: fakeJwt(3600), user: fakeUser });
    await settle();

    expect(navigateByUrl).toHaveBeenCalledWith('/home');
  });

  it('goes back to the page the user originally asked for', async () => {
    fixture.componentRef.setInput('returnUrl', '/consumers/12');
    await fill('alice@crm.test', 'alice');
    await submit();

    http.expectOne('/api/auth/login').flush({ token: fakeJwt(3600), user: fakeUser });
    await settle();

    expect(navigateByUrl).toHaveBeenCalledWith('/consumers/12');
  });

  it.each(['https://evil.example', '//evil.example', 'consumers'])(
    'ignores a returnUrl that is not an in-app absolute path (%s)',
    async (returnUrl) => {
      fixture.componentRef.setInput('returnUrl', returnUrl);
      await fill('alice@crm.test', 'alice');
      await submit();

      http.expectOne('/api/auth/login').flush({ token: fakeJwt(3600), user: fakeUser });
      await settle();

      expect(navigateByUrl).toHaveBeenCalledWith('/home');
    },
  );

  it('shows an error and stays on the page when the credentials are wrong', async () => {
    await fill('alice@crm.test', 'wrong');
    await submit();

    http
      .expectOne('/api/auth/login')
      .flush({ message: 'Invalid credentials' }, { status: 401, statusText: 'Unauthorized' });
    await settle();

    expect(errorTexts()).toEqual(['E-mail ou mot de passe incorrect.']);
    expect(navigateByUrl).not.toHaveBeenCalled();
  });

  it('shows a generic message when the server fails', async () => {
    await fill('alice@crm.test', 'alice');
    await submit();

    http.expectOne('/api/auth/login').flush(null, { status: 500, statusText: 'Server Error' });
    await settle();

    expect(errorTexts()).toEqual(['Connexion impossible pour le moment. Réessayez plus tard.']);
    expect(navigateByUrl).not.toHaveBeenCalled();
  });
});
