import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_BASE_URL } from '../http/api-base-url';
import { Authentication } from './authentication';

/**
 * Adds `Authorization: Bearer <token>` to requests sent to OUR API only.
 * Sending the token to any other origin (a CDN, a third-party API...) would leak it.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const token = inject(Authentication).token();
  const isApiRequest = request.url.startsWith(`${inject(API_BASE_URL)}/`);

  if (token === null || !isApiRequest) {
    return next(request);
  }
  return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
