import { HttpClient } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { map, Observable, tap } from 'rxjs';
import { API_BASE_URL } from '../http/api-base-url';
import { AuthResponse, Credentials, Session, User } from './auth.models';
import { readTokenExpiry } from './jwt';

const STORAGE_KEY = 'crm.session';

/**
 * Holds the current session (token + user) and exposes it as signals.
 *
 * Storage choice: the session lives in `sessionStorage` (cleared when the tab is closed).
 * It survives a page reload but is readable by any script running on the page, so an XSS
 * flaw would leak the token. Production-grade alternatives: keep the token in memory only,
 * or use an `HttpOnly` cookie set by the server.
 */
@Service()
export class Authentication {
  private readonly http = inject(HttpClient);
  private readonly apiBaseUrl = inject(API_BASE_URL);

  private readonly session = signal<Session | null>(this.restoreSession());

  readonly user = computed<User | null>(() => this.session()?.user ?? null);
  readonly token = computed<string | null>(() => this.session()?.token ?? null);
  readonly isAuthenticated = computed(() => this.session() !== null);

  login(credentials: Credentials): Observable<User> {
    return this.http.post<AuthResponse>(`${this.apiBaseUrl}/auth/login`, credentials).pipe(
      tap(({ token, user }) => this.startSession({ token, user })),
      map(({ user }) => user),
    );
  }

  logout(): void {
    this.session.set(null);
    this.removeStoredSession();
  }

  /**
   * Whether a session exists AND its token is not expired.
   * Not a signal: the answer changes with time, not with state. Used by the route guard.
   * An expired session is cleaned up on the spot.
   */
  hasValidSession(): boolean {
    const token = this.token();
    if (token === null) {
      return false;
    }
    if (this.isExpired(token)) {
      this.logout();
      return false;
    }
    return true;
  }

  private startSession(session: Session): void {
    this.session.set(session);
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Storage unavailable (private mode, quota...): the session simply will not survive a reload.
    }
  }

  private restoreSession(): Session | null {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw === null) {
        return null;
      }
      const parsed: unknown = JSON.parse(raw);
      if (this.isSession(parsed) && !this.isExpired(parsed.token)) {
        return parsed;
      }
    } catch {
      // Corrupted storage content: ignore it.
    }
    this.removeStoredSession();
    return null;
  }

  private removeStoredSession(): void {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // Nothing to clean if storage is unavailable.
    }
  }

  private isExpired(token: string): boolean {
    const expiry = readTokenExpiry(token);
    return expiry === null || expiry <= Date.now();
  }

  /** Runtime check: data coming from storage is untrusted, so we do not just cast it. */
  private isSession(value: unknown): value is Session {
    if (typeof value !== 'object' || value === null) {
      return false;
    }
    const { token, user } = value as Partial<Record<keyof Session, unknown>>;
    return typeof token === 'string' && typeof user === 'object' && user !== null;
  }
}
