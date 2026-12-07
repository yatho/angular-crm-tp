import { Component } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { fakeJwt, fakeUser } from '../../../testing/fakes';
import { authGuard } from './auth-guard';

@Component({ template: 'private page' })
class PrivatePage {}

@Component({ template: 'login page' })
class LoginPage {}

describe('authGuard', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  const setup = () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'private', component: PrivatePage, canActivate: [authGuard] },
          { path: 'login', component: LoginPage },
        ]),
      ],
    });
    return RouterTestingHarness.create();
  };

  it('redirects to /login with the requested URL when nobody is signed in', async () => {
    const harness = await setup();

    await harness.navigateByUrl('/private?tab=2');

    expect(TestBed.inject(Router).url).toBe('/login?returnUrl=%2Fprivate%3Ftab%3D2');
  });

  it('lets a signed-in user through', async () => {
    sessionStorage.setItem('crm.session', JSON.stringify({ token: fakeJwt(3600), user: fakeUser }));
    const harness = await setup();

    await harness.navigateByUrl('/private');

    expect(TestBed.inject(Router).url).toBe('/private');
  });

  it('redirects when the stored token has expired', async () => {
    sessionStorage.setItem('crm.session', JSON.stringify({ token: fakeJwt(-5), user: fakeUser }));
    const harness = await setup();

    await harness.navigateByUrl('/private');

    expect(TestBed.inject(Router).url).toContain('/login');
  });
});
