import { MatPaginatorIntl } from '@angular/material/paginator';
import { Routes } from '@angular/router';
import { FrenchPaginatorIntl } from '../../shared/french-paginator-intl';

/**
 * Child routes of `/consumers`, loaded lazily (a separate JavaScript chunk is downloaded
 * the first time the user opens this area).
 *
 * `providers` on a route create an injector scoped to this route and its children: the French
 * paginator labels (and the paginator code they import) are only loaded with this area,
 * not in the initial bundle.
 *
 * Order matters: `new` must be declared before `:id`, otherwise "new" would be read as an id.
 */
export const CONSUMER_ROUTES: Routes = [
  {
    path: '',
    providers: [{ provide: MatPaginatorIntl, useClass: FrenchPaginatorIntl }],
    children: [
      {
        path: '',
        title: 'Clients',
        loadComponent: () => import('./consumer-list/consumer-list').then((m) => m.ConsumerList),
      },
      {
        path: 'new',
        title: 'Nouveau client',
        loadComponent: () => import('./consumer-form/consumer-form').then((m) => m.ConsumerForm),
      },
      {
        path: ':id',
        title: 'Modifier un client',
        loadComponent: () => import('./consumer-form/consumer-form').then((m) => m.ConsumerForm),
      },
    ],
  },
];
