import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { provideRouter, Router } from '@angular/router';
import { fakeJwt, fakeUser } from '../../../testing/fakes';
import { Authentication } from '../auth/authentication';
import { errorInterceptor } from './error-interceptor';

@Component({ template: '' })
class Page {}

describe('errorInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let router: Router;
  let authentication: Authentication;
  const snackBar = { open: vi.fn() };

  beforeEach(async () => {
    snackBar.open.mockClear();
    sessionStorage.setItem('crm.session', JSON.stringify({ token: fakeJwt(3600), user: fakeUser }));
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'consumers', component: Page },
          { path: 'login', component: Page },
        ]),
        { provide: MatSnackBar, useValue: snackBar },
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    authentication = TestBed.inject(Authentication);
    await router.navigateByUrl('/consumers');
  });

  afterEach(() => {
    controller.verify();
    sessionStorage.clear();
  });

  /** Sends a request and answers it with the given status, returning what the subscriber received. */
  const failWith = (url: string, status: number): { error?: unknown } => {
    const result: { error?: unknown } = {};
    http.get(url).subscribe({ error: (error: unknown) => (result.error = error) });
    controller.expectOne(url).flush(null, { status, statusText: 'error' });
    return result;
  };

  it('signs out and goes back to the login page on a 401 from the API', async () => {
    const result = failWith('/api/consumers', 401);
    await TestBed.inject(Router).navigated; // let the redirection finish
    await new Promise((resolve) => setTimeout(resolve));

    expect(authentication.isAuthenticated()).toBe(false);
    expect(router.url).toBe('/login?returnUrl=%2Fconsumers');
    expect(snackBar.open).toHaveBeenCalledWith(
      expect.stringContaining('session'),
      'OK',
      expect.anything(),
    );
    expect(result.error).toBeDefined(); // the error is always re-thrown to the caller
  });

  it('leaves a 401 from the login call alone (wrong password is not an expired session)', () => {
    failWith('/api/auth/login', 401);

    expect(authentication.isAuthenticated()).toBe(true);
    expect(snackBar.open).not.toHaveBeenCalled();
  });

  it.each([500, 503, 0])('warns the user on a %i', (status) => {
    failWith('/api/consumers', status);

    expect(snackBar.open).toHaveBeenCalledTimes(1);
    expect(authentication.isAuthenticated()).toBe(true);
  });

  it.each([400, 404])(
    'does not handle business errors such as %i (the component does)',
    (status) => {
      const result = failWith('/api/consumers/1', status);

      expect(snackBar.open).not.toHaveBeenCalled();
      expect(result.error).toBeDefined();
    },
  );

  it('ignores errors from other origins', () => {
    failWith('https://third-party.example/data', 401);

    expect(authentication.isAuthenticated()).toBe(true);
    expect(snackBar.open).not.toHaveBeenCalled();
  });
});
