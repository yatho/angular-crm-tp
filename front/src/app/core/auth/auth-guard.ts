import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Authentication } from './authentication';

/**
 * Protects routes that need a signed-in user.
 * Returning a `UrlTree` (instead of calling `navigate()` and returning `false`) lets the router
 * cancel the current navigation and redirect in one atomic step.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  if (inject(Authentication).hasValidSession()) {
    return true;
  }
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};
