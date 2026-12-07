import { InjectionToken } from '@angular/core';

/**
 * Base URL of the REST API. No URL is hard-coded anywhere else in the app.
 *
 * In development the Angular dev server proxies `/api/*` to the back-end
 * (see `proxy.conf.json`), which also avoids any CORS configuration.
 * In production, override the value in `app.config.ts` (or serve the API under `/api`).
 */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  providedIn: 'root',
  factory: () => '/api',
});
