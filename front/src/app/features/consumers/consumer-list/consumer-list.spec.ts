import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import localeFr from '@angular/common/locales/fr';
import { LOCALE_ID } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MATERIAL_ANIMATIONS } from '@angular/material/core';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatPaginator, MatPaginatorIntl } from '@angular/material/paginator';
import { provideRouter } from '@angular/router';
import { fakeConsumer } from '../../../../testing/fakes';
import { FrenchPaginatorIntl } from '../../../shared/french-paginator-intl';
import { Consumer } from '../consumer.model';
import { ConsumerList } from './consumer-list';

registerLocaleData(localeFr);

const SEARCH_DEBOUNCE_WAIT_MS = 350; // a bit more than the 300 ms debounce of the component

/**
 * Testing note: while an HTTP request is in flight, Angular considers the app "unstable"
 * (`fixture.whenStable()` and Material harnesses wait for it). So, whenever an action is expected to
 * START a request that the test answers afterwards, we act through the DOM and call
 * `fixture.detectChanges()` instead of awaiting stability.
 */
describe('ConsumerList', () => {
  let fixture: ComponentFixture<ConsumerList>;
  let loader: HarnessLoader;
  let rootLoader: HarnessLoader;
  let http: HttpTestingController;

  const people = (count: number, firstId = 1): Consumer[] =>
    Array.from({ length: count }, (_, index) =>
      fakeConsumer({
        id: firstId + index,
        firstname: `Prenom${firstId + index}`,
        lastname: `Nom${firstId + index}`,
        email: `person${firstId + index}@example.test`,
      }),
    );

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConsumerList],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LOCALE_ID, useValue: 'fr-FR' },
        { provide: MatPaginatorIntl, useClass: FrenchPaginatorIntl },
        // No CSS animation in tests: the dialog closes (and emits `afterClosed`) immediately.
        { provide: MATERIAL_ANIMATIONS, useValue: { animationsDisabled: true } },
      ],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(ConsumerList);
    loader = TestbedHarnessEnvironment.loader(fixture);
    rootLoader = TestbedHarnessEnvironment.documentRootLoader(fixture);
    fixture.detectChanges(); // runs the effect that sends the first request
  });

  afterEach(() => http.verify());

  const host = (): HTMLElement => fixture.nativeElement;

  /** The list request currently waiting for an answer. */
  const pendingListRequest = (): TestRequest =>
    http.expectOne((request) => request.method === 'GET' && request.url === '/api/consumers');

  const answerList = async (items: Consumer[], total = items.length): Promise<void> => {
    pendingListRequest().flush(items, { headers: { 'X-Total-Count': String(total) } });
    await fixture.whenStable();
  };

  /** A request issued after an asynchronous step (dialog closing...): retry until it shows up. */
  const nextRequest = (url: string): Promise<TestRequest> =>
    vi.waitFor(() => {
      // `tick()` renders the closing dialog and runs its callbacks WITHOUT waiting for HTTP requests
      // (unlike `whenStable()`, which would wait forever for the request we are looking for).
      TestBed.tick();
      return http.expectOne(url);
    });

  const rowsText = (): string[][] =>
    Array.from(host().querySelectorAll('tr[mat-row]')).map((row) =>
      Array.from(row.querySelectorAll('td')).map((cell) =>
        (cell.textContent ?? '').replace(/\s+/g, ' ').trim(),
      ),
    );

  const rangeLabel = (): string =>
    host().querySelector('.mat-mdc-paginator-range-label')?.textContent?.trim() ?? '';

  const click = (selector: string, root: ParentNode = host()): void => {
    const target = root.querySelector<HTMLElement>(selector);
    if (!target) {
      throw new Error(`Nothing matches ${selector}`);
    }
    target.click();
    fixture.detectChanges();
  };

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  describe('loading and display', () => {
    it('requests the first page, filtered by nothing', () => {
      const request = pendingListRequest();

      expect(request.request.params.get('q')).toBe('');
      expect(request.request.params.get('_page')).toBe('1');
      expect(request.request.params.get('_limit')).toBe('10');
      request.flush([], { headers: { 'X-Total-Count': '0' } });
    });

    it('shows a progress bar while loading, then the rows', async () => {
      expect(host().querySelector('mat-progress-bar')).not.toBeNull();

      await answerList(people(3), 3);

      expect(host().querySelector('mat-progress-bar')).toBeNull();
      expect(rowsText()).toHaveLength(3);
    });

    it('formats name, phone and creation date', async () => {
      await answerList([
        fakeConsumer({
          id: 7,
          civility: 'M.',
          firstname: 'Alan',
          lastname: 'Turing',
          phone: '0102030405',
        }),
      ]);

      expect(rowsText()[0]?.slice(0, 4)).toEqual([
        'M. Alan Turing',
        'ada@example.test',
        '01 02 03 04 05',
        '15/06/2025',
      ]);
    });

    it('displays the total from the X-Total-Count header in the paginator', async () => {
      await answerList(people(10), 42);

      expect(rangeLabel()).toBe('1 – 10 sur 42');
    });

    it('shows an empty state when nothing matches', async () => {
      await answerList([], 0);

      expect(host().textContent).toContain('Aucun client ne correspond à votre recherche.');
      expect(host().querySelector('table')).toBeNull();
    });

    it('shows an error with a retry button when the request fails, and retries', async () => {
      pendingListRequest().flush(null, { status: 500, statusText: 'Server Error' });
      await fixture.whenStable();

      expect(host().querySelector('[role=alert]')?.textContent).toContain(
        'Impossible de charger la liste des clients.',
      );

      click('[role=alert] button');
      await answerList(people(2), 2);

      expect(rowsText()).toHaveLength(2);
      expect(host().querySelector('[role=alert]')).toBeNull();
    });
  });

  describe('search', () => {
    it('waits for the user to stop typing, then queries the API from page 1', async () => {
      await answerList(people(10), 42);

      await (await loader.getHarness(MatInputHarness)).setValue('ada');
      http.expectNone((request) => request.params.get('q') === 'ada'); // still within the debounce delay

      await sleep(SEARCH_DEBOUNCE_WAIT_MS);
      fixture.detectChanges();

      const request = pendingListRequest();
      expect(request.request.params.get('q')).toBe('ada');
      expect(request.request.params.get('_page')).toBe('1');
      request.flush([], { headers: { 'X-Total-Count': '0' } });
    });

    it('goes back to page 1 when the search changes while on another page', async () => {
      await answerList(people(10), 42);
      click('.mat-mdc-paginator-navigation-next');
      await answerList(people(10, 11), 42);

      await (await loader.getHarness(MatInputHarness)).setValue('nom');
      await sleep(SEARCH_DEBOUNCE_WAIT_MS);
      fixture.detectChanges();

      const request = pendingListRequest();
      expect(request.request.params.get('q')).toBe('nom');
      expect(request.request.params.get('_page')).toBe('1');
      request.flush([], { headers: { 'X-Total-Count': '0' } });
    });
  });

  describe('pagination', () => {
    it('requests the next page', async () => {
      await answerList(people(10), 42);

      click('.mat-mdc-paginator-navigation-next');

      const request = pendingListRequest();
      expect(request.request.params.get('_page')).toBe('2');
      expect(request.request.params.get('_limit')).toBe('10');
      request.flush(people(10, 11), { headers: { 'X-Total-Count': '42' } });
    });

    it('keeps the current rows and total visible while the next page is loading', async () => {
      await answerList(people(10), 42);

      click('.mat-mdc-paginator-navigation-next');

      expect(rowsText()).toHaveLength(10);
      expect(rowsText()[0]?.[0]).toContain('Prenom1 ');
      expect(host().querySelector('mat-progress-bar')).not.toBeNull();
      // The paginator already shows the requested page, and the total did not drop to 0.
      expect(rangeLabel()).toBe('11 – 20 sur 42');

      await answerList(people(10, 11), 42);

      expect(rowsText()[0]?.[0]).toContain('Prenom11 ');
      expect(rangeLabel()).toBe('11 – 20 sur 42');
    });

    it('requests another page size from page 1', async () => {
      await answerList(people(10), 42);
      const paginator = fixture.debugElement.query(
        (debug) => debug.componentInstance instanceof MatPaginator,
      ).componentInstance as MatPaginator;

      paginator.page.emit({ pageIndex: 0, previousPageIndex: 0, pageSize: 25, length: 42 });
      fixture.detectChanges();

      const request = pendingListRequest();
      expect(request.request.params.get('_limit')).toBe('25');
      expect(request.request.params.get('_page')).toBe('1');
      request.flush(people(25), { headers: { 'X-Total-Count': '42' } });
    });
  });

  describe('deleting a consumer', () => {
    /** Opens the confirmation dialog of the first row and returns its harness. */
    const openDeleteDialog = async (): Promise<MatDialogHarness> => {
      click('[aria-label^="Supprimer"]');
      return rootLoader.getHarness(MatDialogHarness);
    };

    const confirm = () => click('mat-dialog-actions button:last-child', document);
    const cancel = () => click('mat-dialog-actions button:first-child', document);

    it('asks for confirmation, deletes, then reloads the list', async () => {
      await answerList(people(3), 3);

      const dialog = await openDeleteDialog();
      expect(await dialog.getText()).toContain('Prenom1 Nom1 sera définitivement supprimé(e).');
      confirm();

      const deletion = await nextRequest('/api/consumers/1');
      expect(deletion.request.method).toBe('DELETE');
      deletion.flush(null, { status: 204, statusText: 'No Content' });
      fixture.detectChanges(); // the list reloads: a new request is now in flight

      await answerList(people(2, 2), 2);
      expect(rowsText()).toHaveLength(2);
    });

    it('does nothing when the user cancels', async () => {
      await answerList(people(3), 3);

      await openDeleteDialog();
      cancel();
      await fixture.whenStable();

      http.expectNone((request) => request.method === 'DELETE');
      expect(rowsText()).toHaveLength(3);
    });

    it('goes back one page after deleting the only row of the last page', async () => {
      await answerList(people(10), 11);
      click('.mat-mdc-paginator-navigation-next');
      await answerList([fakeConsumer({ id: 11, firstname: 'Last', lastname: 'One' })], 11);

      await openDeleteDialog();
      confirm();
      (await nextRequest('/api/consumers/11')).flush(null, {
        status: 204,
        statusText: 'No Content',
      });
      fixture.detectChanges(); // the page signal changed: a new request is now in flight

      expect(pendingListRequest().request.params.get('_page')).toBe('1');
    });

    it('refreshes the list when the consumer was already deleted elsewhere (404)', async () => {
      await answerList(people(3), 3);

      await openDeleteDialog();
      confirm();
      (await nextRequest('/api/consumers/1')).flush(null, { status: 404, statusText: 'Not Found' });
      fixture.detectChanges(); // the list reloads: a new request is now in flight

      await answerList(people(2, 2), 2);
      expect(rowsText()).toHaveLength(2);
    });
  });
});
