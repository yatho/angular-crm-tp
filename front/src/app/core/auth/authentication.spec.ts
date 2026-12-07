import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { fakeJwt, fakeUser } from '../../../testing/fakes';
import { AuthResponse } from './auth.models';
import { Authentication } from './authentication';

const STORAGE_KEY = 'crm.session';

describe('Authentication', () => {
  let http: HttpTestingController;

  /** The service restores its session when it is created: create it only after preparing storage. */
  const createService = (): Authentication => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(Authentication);
  };

  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
  });

  describe('login', () => {
    it('posts the credentials, then exposes and stores the session', () => {
      const service = createService();
      const response: AuthResponse = { token: fakeJwt(3600), user: fakeUser };
      let emitted;

      service
        .login({ email: 'alice@crm.test', password: 'alice' })
        .subscribe((user) => (emitted = user));

      const request = http.expectOne('/api/auth/login');
      expect(request.request.method).toBe('POST');
      expect(request.request.body).toEqual({ email: 'alice@crm.test', password: 'alice' });
      request.flush(response);

      expect(emitted).toEqual(fakeUser);
      expect(service.isAuthenticated()).toBe(true);
      expect(service.user()).toEqual(fakeUser);
      expect(service.token()).toBe(response.token);
      expect(JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null')).toEqual(response);
    });

    it('stays signed out and forwards the error when the credentials are rejected', () => {
      const service = createService();
      let status: number | undefined;

      service.login({ email: 'alice@crm.test', password: 'nope' }).subscribe({
        error: (error: { status: number }) => (status = error.status),
      });
      http
        .expectOne('/api/auth/login')
        .flush({ message: 'Invalid credentials' }, { status: 401, statusText: 'Unauthorized' });

      expect(status).toBe(401);
      expect(service.isAuthenticated()).toBe(false);
      expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
    });
  });

  describe('logout', () => {
    it('clears the session signals and the storage', () => {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ token: fakeJwt(3600), user: fakeUser }));
      const service = createService();
      expect(service.isAuthenticated()).toBe(true);

      service.logout();

      expect(service.isAuthenticated()).toBe(false);
      expect(service.user()).toBeNull();
      expect(service.token()).toBeNull();
      expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
    });
  });

  describe('session restoration (page reload)', () => {
    it('restores a valid stored session', () => {
      const token = fakeJwt(3600);
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ token, user: fakeUser }));

      const service = createService();

      expect(service.token()).toBe(token);
      expect(service.user()).toEqual(fakeUser);
    });

    it('discards an expired stored session', () => {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ token: fakeJwt(-60), user: fakeUser }));

      const service = createService();

      expect(service.isAuthenticated()).toBe(false);
      expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
    });

    it.each([
      ['invalid JSON', '{ nope'],
      ['a wrong shape', JSON.stringify({ foo: 'bar' })],
      ['a null value', 'null'],
    ])('ignores a corrupted storage content (%s)', (_label, content) => {
      sessionStorage.setItem(STORAGE_KEY, content);

      const service = createService();

      expect(service.isAuthenticated()).toBe(false);
      expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
    });
  });

  describe('hasValidSession', () => {
    it('is false without session', () => {
      expect(createService().hasValidSession()).toBe(false);
    });

    it('is true while the token is valid', () => {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ token: fakeJwt(3600), user: fakeUser }));
      expect(createService().hasValidSession()).toBe(true);
    });

    it('turns false, and signs out, once the token has expired', () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-01-01T10:00:00Z'));
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ token: fakeJwt(60), user: fakeUser }));
      const service = createService();
      expect(service.hasValidSession()).toBe(true);

      vi.setSystemTime(new Date('2026-01-01T10:02:00Z'));

      expect(service.hasValidSession()).toBe(false);
      expect(service.isAuthenticated()).toBe(false);
    });
  });
});
