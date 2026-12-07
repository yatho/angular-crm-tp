import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, signal } from '@angular/core';
import { email, form, FormField, FormRoot, required } from '@angular/forms/signals';
import type { TreeValidationResult } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatCard, MatCardContent, MatCardHeader, MatCardTitle } from '@angular/material/card';
import { MatFormField, MatError, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Credentials } from '../../../core/auth/auth.models';
import { Authentication } from '../../../core/auth/authentication';
import { Autofocus } from '../../../shared/autofocus';

const DEFAULT_REDIRECT = '/home';

@Component({
  imports: [
    Autofocus,
    FormField,
    FormRoot,
    MatButton,
    MatCard,
    MatCardContent,
    MatCardHeader,
    MatCardTitle,
    MatError,
    MatFormField,
    MatInput,
    MatLabel,
  ],
  selector: 'crm-login',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login {
  /**
   * Page the user wanted to open before being redirected here (`/login?returnUrl=/consumers`).
   * Query parameters are bound to inputs thanks to `withComponentInputBinding()`.
   */
  readonly returnUrl = input<string>();

  private readonly authentication = inject(Authentication);
  private readonly router = inject(Router);

  /** The model is the single source of truth: the form reads and writes this signal. */
  private readonly model = signal<Credentials>({ email: '', password: '' });

  protected readonly loginForm = form(
    this.model,
    (path) => {
      required(path.email, { message: "L'adresse e-mail est obligatoire." });
      email(path.email, { message: "Cette adresse e-mail n'est pas valide." });
      required(path.password, { message: 'Le mot de passe est obligatoire.' });
    },
    // `submission.action` only runs when the form is valid; invalid fields are marked as touched.
    { submission: { action: () => this.signIn() } },
  );

  private async signIn(): Promise<TreeValidationResult> {
    try {
      await firstValueFrom(this.authentication.login(this.model()));
    } catch (error) {
      const wrongCredentials = error instanceof HttpErrorResponse && error.status === 401;
      return {
        kind: wrongCredentials ? 'credentials' : 'server',
        message: wrongCredentials
          ? 'E-mail ou mot de passe incorrect.'
          : 'Connexion impossible pour le moment. Réessayez plus tard.',
      };
    }
    await this.router.navigateByUrl(this.targetUrl());
    return undefined;
  }

  /** Only in-app absolute paths are accepted: never follow an arbitrary URL from the query string. */
  private targetUrl(): string {
    const url = this.returnUrl();
    return url !== undefined && url.startsWith('/') && !url.startsWith('//')
      ? url
      : DEFAULT_REDIRECT;
  }
}
