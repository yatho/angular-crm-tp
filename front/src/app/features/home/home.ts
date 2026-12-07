import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { Authentication } from '../../core/auth/authentication';

@Component({
  imports: [MatButton, RouterLink],
  selector: 'crm-home',
  styleUrl: './home.scss',
  templateUrl: './home.html',
})
export class Home {
  protected readonly user = inject(Authentication).user;
}
