import { Component, inject } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatIcon } from '@angular/material/icon';
import { MatToolbar } from '@angular/material/toolbar';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Authentication } from './core/auth/authentication';

@Component({
  imports: [
    MatButton,
    MatIcon,
    MatIconButton,
    MatToolbar,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
  ],
  selector: 'crm-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly authentication = inject(Authentication);
  private readonly router = inject(Router);

  protected logout(): void {
    this.authentication.logout();
    void this.router.navigate(['/login']);
  }

  /**
   * "Skip to content" link for keyboard and screen-reader users.
   * A plain `href="#main"` would be resolved against `<base href="/">` and reload the home route,
   * so the focus is moved by hand.
   */
  protected skipToContent(event: Event, main: HTMLElement): void {
    event.preventDefault();
    main.focus();
  }
}
