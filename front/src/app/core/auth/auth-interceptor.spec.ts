import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { fakeJwt, fakeUser } from '../../../testing/fakes';
import { authInterceptor } from './auth-interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;

  const setup = (token: string | null) => {
    sessionStorage.clear();
    if (token !== null) {
      sessionStorage.setItem('crm.session', JSON.stringify({ token, user: fakeUser }));
    }
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
  };

  afterEach(() => controller.verify());

  it('adds the bearer token to API requests', () => {
    const token = fakeJwt(3600);
    setup(token);

    http.get('/api/consumers').subscribe();

    const request = controller.expectOne('/api/consumers');
    expect(request.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    request.flush([]);
  });

  it('never sends the token to another origin', () => {
    setup(fakeJwt(3600));

    http.get('https://third-party.example/data').subscribe();

    const request = controller.expectOne('https://third-party.example/data');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });

  it('does not match look-alike paths such as /apix', () => {
    setup(fakeJwt(3600));

    http.get('/apix/consumers').subscribe();

    const request = controller.expectOne('/apix/consumers');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });

  it('sends no Authorization header when nobody is signed in', () => {
    setup(null);

    http.get('/api/consumers').subscribe();

    const request = controller.expectOne('/api/consumers');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush([]);
  });
});
