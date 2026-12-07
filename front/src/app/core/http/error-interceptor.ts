import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Authentication } from '../auth/authentication';
import { API_BASE_URL } from './api-base-url';

const SNACK_BAR_DURATION_MS = 6000;

/**
 * Cross-cutting HTTP error handling:
 * - 401 on an API call (except the login call itself): the session is not valid anymore
 *   (expired token...) -> sign out and go back to the login page.
 * - network failure (status 0) or server error (5xx): tell the user something went wrong.
 *
 * Business errors (400 validation, 404...) are NOT handled here: only the calling
 * component knows what to do with them. The error is always re-thrown.
 */
export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  const authentication = inject(Authentication);
  const router = inject(Router);
  const snackBar = inject(MatSnackBar);
  const apiBaseUrl = inject(API_BASE_URL);

  return next(request).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && request.url.startsWith(`${apiBaseUrl}/`)) {
        const isLoginCall = request.url === `${apiBaseUrl}/auth/login`;

        if (error.status === 401 && !isLoginCall) {
          authentication.logout();
          snackBar.open('Votre session a expiré, veuillez vous reconnecter.', 'OK', {
            duration: SNACK_BAR_DURATION_MS,
          });
          void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
        } else if (error.status === 0 || error.status >= 500) {
          snackBar.open(
            'Le serveur est injoignable ou a rencontré une erreur. Réessayez plus tard.',
            'OK',
            {
              duration: SNACK_BAR_DURATION_MS,
            },
          );
        }
      }
      return throwError(() => error);
    }),
  );
};
