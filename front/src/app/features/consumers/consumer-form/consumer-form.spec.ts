import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatInputHarness } from '@angular/material/input/testing';
import { MatRadioGroupHarness } from '@angular/material/radio/testing';
import { provideRouter, Router } from '@angular/router';
import { fakeConsumer } from '../../../../testing/fakes';
import { ConsumerForm } from './consumer-form';

/**
 * See the note in consumer-list.spec.ts: while a request is in flight `whenStable()` and the
 * harnesses wait for it, so we only call `settle()` once every request has been answered.
 */
describe('ConsumerForm', () => {
  let fixture: ComponentFixture<ConsumerForm>;
  let loader: HarnessLoader;
  let http: HttpTestingController;
  let navigate: ReturnType<typeof vi.spyOn>;

  /** `id` is the route parameter: omit it for the "create" mode. */
  const create = async (id?: string): Promise<void> => {
    await TestBed.configureTestingModule({
      imports: [ConsumerForm],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(ConsumerForm);
    if (id !== undefined) {
      fixture.componentRef.setInput('id', id);
    }
    loader = TestbedHarnessEnvironment.loader(fixture);
    fixture.detectChanges();
  };

  afterEach(() => http.verify());

  const host = (): HTMLElement => fixture.nativeElement;

  const settle = async (): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };

  const input = (autocomplete: string) =>
    loader.getHarness(MatInputHarness.with({ selector: `[autocomplete=${autocomplete}]` }));

  const fillValidForm = async (): Promise<void> => {
    await (await loader.getHarness(MatRadioGroupHarness)).checkRadioButton({ label: 'Mme' });
    await (await input('given-name')).setValue('Ada');
    await (await input('family-name')).setValue('Lovelace');
    await (await input('email')).setValue('ada@example.test');
    await (await input('tel')).setValue('01 23 45 67 89');
  };

  const submit = (): void => {
    host().querySelector<HTMLButtonElement>('button[type=submit]')?.click();
  };

  const errorTexts = (): string[] =>
    Array.from(host().querySelectorAll('mat-error, .field-error')).map((e) =>
      (e.textContent ?? '').trim(),
    );

  describe('create mode (/consumers/new)', () => {
    beforeEach(() => create());

    it('shows an empty form and does not call the API to load anything', () => {
      expect(host().querySelector('h1')?.textContent).toContain('Nouveau client');
      http.expectNone(() => true);
    });

    it('focuses the first name field', () => {
      expect(document.activeElement).toBe(host().querySelector('[autocomplete=given-name]'));
    });

    it('blocks the submission and explains what is missing', async () => {
      submit();
      await settle();

      http.expectNone(() => true);
      expect(errorTexts()).toEqual([
        'La civilité est obligatoire.',
        'Le prénom est obligatoire.',
        'Le nom est obligatoire.',
        "L'adresse e-mail est obligatoire.",
      ]);
    });

    it.each([
      ['abc', 'Saisissez 10 chiffres (ex. 01 23 45 67 89).'],
      ['01 23 45', 'Saisissez 10 chiffres (ex. 01 23 45 67 89).'],
    ])('rejects the phone number "%s"', async (phone, message) => {
      await fillValidForm();
      await (await input('tel')).setValue(phone);
      submit();
      await settle();

      http.expectNone(() => true);
      expect(errorTexts()).toEqual([message]);
    });

    it.each(['0123456789', '01 23 45 67 89', '01.23.45.67.89', ''])(
      'accepts the phone number "%s"',
      async (phone) => {
        await fillValidForm();
        await (await input('tel')).setValue(phone);
        submit();

        http.expectOne({ method: 'POST', url: '/api/consumers' }).flush(fakeConsumer({ id: 99 }), {
          status: 201,
          statusText: 'Created',
        });
        await settle();
      },
    );

    it('creates the consumer then goes back to the list', async () => {
      await fillValidForm();
      submit();

      const request = http.expectOne({ method: 'POST', url: '/api/consumers' });
      expect(request.request.body).toEqual({
        civility: 'Mme',
        firstname: 'Ada',
        lastname: 'Lovelace',
        email: 'ada@example.test',
        phone: '01 23 45 67 89',
      });
      request.flush(fakeConsumer({ id: 99 }), { status: 201, statusText: 'Created' });
      await settle();

      expect(navigate).toHaveBeenCalledWith(['/consumers']);
    });

    it('displays the server-side validation errors next to the right fields', async () => {
      await fillValidForm();
      submit();

      http
        .expectOne({ method: 'POST', url: '/api/consumers' })
        .flush(
          { message: 'Validation failed', errors: { email: 'email must be a valid address' } },
          { status: 400, statusText: 'Bad Request' },
        );
      await settle();

      expect(errorTexts()).toEqual(['email must be a valid address']);
      expect(navigate).not.toHaveBeenCalled();
    });

    it('shows a generic message when the server fails', async () => {
      await fillValidForm();
      submit();

      http
        .expectOne({ method: 'POST', url: '/api/consumers' })
        .flush(null, { status: 500, statusText: 'Server Error' });
      await settle();

      expect(host().querySelector('[role=alert]')?.textContent).toContain(
        "L'enregistrement a échoué.",
      );
      expect(navigate).not.toHaveBeenCalled();
    });
  });

  describe('edit mode (/consumers/:id)', () => {
    const pendingLoad = (): TestRequest =>
      http.expectOne({ method: 'GET', url: '/api/consumers/7' });

    beforeEach(() => create('7'));

    it('loads the consumer, showing a progress bar meanwhile', async () => {
      expect(host().querySelector('mat-progress-bar')).not.toBeNull();
      expect(host().querySelector('form')).toBeNull();

      pendingLoad().flush(fakeConsumer({ id: 7 }));
      await settle();

      expect(host().querySelector('mat-progress-bar')).toBeNull();
      expect(host().querySelector('h1')?.textContent).toContain('Modifier le client');
    });

    it('pre-fills the form with the loaded consumer', async () => {
      pendingLoad().flush(
        fakeConsumer({
          id: 7,
          civility: 'M.',
          firstname: 'Alan',
          lastname: 'Turing',
          email: 'alan@example.test',
          phone: '0102030405',
        }),
      );
      await settle();

      expect(await (await loader.getHarness(MatRadioGroupHarness)).getCheckedValue()).toBe('M.');
      expect(await (await input('given-name')).getValue()).toBe('Alan');
      expect(await (await input('family-name')).getValue()).toBe('Turing');
      expect(await (await input('email')).getValue()).toBe('alan@example.test');
      expect(await (await input('tel')).getValue()).toBe('0102030405');
    });

    it('updates (PUT) the consumer without ever sending server-owned fields', async () => {
      pendingLoad().flush(fakeConsumer({ id: 7 }));
      await settle();

      await (await input('family-name')).setValue('King');
      submit();

      const request = http.expectOne({ method: 'PUT', url: '/api/consumers/7' });
      expect(request.request.body).toEqual({
        civility: 'Mme',
        firstname: 'Ada',
        lastname: 'King',
        email: 'ada@example.test',
        phone: '0123456789',
      });
      http.expectNone({ method: 'POST', url: '/api/consumers' }); // editing must NEVER create a duplicate
      request.flush(fakeConsumer({ id: 7, lastname: 'King' }));
      await settle();

      expect(navigate).toHaveBeenCalledWith(['/consumers']);
    });

    it('explains that the consumer does not exist (404), without a retry button', async () => {
      pendingLoad().flush(null, { status: 404, statusText: 'Not Found' });
      await settle();

      expect(host().querySelector('[role=alert]')?.textContent).toContain(
        "Ce client n'existe pas.",
      );
      expect(host().textContent).not.toContain('Réessayer');
      expect(host().querySelector('form')).toBeNull();
    });

    it('offers to retry when loading fails for another reason', async () => {
      pendingLoad().flush(null, { status: 500, statusText: 'Server Error' });
      await settle();

      expect(host().querySelector('[role=alert]')?.textContent).toContain(
        'Impossible de charger ce client.',
      );
      host().querySelector<HTMLButtonElement>('[role=alert] button')?.click();
      fixture.detectChanges();

      pendingLoad().flush(fakeConsumer({ id: 7 }));
      await settle();
      expect(host().querySelector('form')).not.toBeNull();
    });
  });
});
