import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { fakeJwt, fakeUser } from '../testing/fakes';
import { App } from './app';
import { Authentication } from './core/auth/authentication';

describe('App shell', () => {
  let fixture: ComponentFixture<App>;

  const create = async (signedIn: boolean): Promise<HTMLElement> => {
    sessionStorage.clear();
    if (signedIn) {
      sessionStorage.setItem(
        'crm.session',
        JSON.stringify({ token: fakeJwt(3600), user: fakeUser }),
      );
    }
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    return fixture.nativeElement;
  };

  it('hides the navigation when nobody is signed in', async () => {
    const host = await create(false);

    expect(host.querySelector('nav')).toBeNull();
    expect(host.querySelector('[aria-label="Se déconnecter"]')).toBeNull();
    expect(host.querySelector('router-outlet')).not.toBeNull();
  });

  it('shows the navigation and the user name when signed in', async () => {
    const host = await create(true);

    const links = Array.from(host.querySelectorAll('nav a')).map((a) => a.textContent?.trim());
    expect(links).toEqual(['Accueil', 'Clients']);
    expect(host.querySelector('.user')?.textContent).toContain('Alice Admin');
  });

  it('signs out and goes to the login page', async () => {
    const host = await create(true);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    host.querySelector<HTMLButtonElement>('[aria-label="Se déconnecter"]')?.click();
    await fixture.whenStable();

    expect(TestBed.inject(Authentication).isAuthenticated()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/login']);
    expect(host.querySelector('nav')).toBeNull();
  });

  it('lets keyboard users jump to the main content', async () => {
    const host = await create(false);
    const main = host.querySelector<HTMLElement>('main');

    host.querySelector<HTMLAnchorElement>('.skip-link')?.click();

    expect(document.activeElement).toBe(main);
  });
});
