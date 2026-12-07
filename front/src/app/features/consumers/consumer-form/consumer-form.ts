import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import {
  email,
  form,
  FormField,
  FormRoot,
  minLength,
  pattern,
  required,
} from '@angular/forms/signals';
import type { TreeValidationResult } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatProgressBar } from '@angular/material/progress-bar';
import { MatRadioButton, MatRadioGroup } from '@angular/material/radio';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Autofocus } from '../../../shared/autofocus';
import { ConsumerApi } from '../consumer-api';
import { Civility, Consumer, ConsumerInput, ValidationErrorBody } from '../consumer.model';

/** 10 digits, optionally grouped by two with spaces or dots: 0123456789, 01 23 45 67 89, 01.23.45.67.89 */
const PHONE_PATTERN = /^(\d{2}[\s.]?){4}\d{2}$/;
const SNACK_BAR_DURATION_MS = 4000;
const FIELDS = ['civility', 'firstname', 'lastname', 'email', 'phone'] as const;

/**
 * Same shape as `ConsumerInput`, except that "no civility chosen yet" must be representable
 * while the form is empty. `toPayload` narrows it back once the form is valid.
 */
type ConsumerFormModel = Omit<ConsumerInput, 'civility'> & { civility: Civility | '' };

const emptyModel = (): ConsumerFormModel => ({
  civility: '',
  firstname: '',
  lastname: '',
  email: '',
  phone: '',
});

const toModel = ({ civility, firstname, lastname, email, phone }: Consumer): ConsumerFormModel => ({
  civility,
  firstname,
  lastname,
  email,
  phone,
});

function toPayload(model: ConsumerFormModel): ConsumerInput | null {
  const { civility, ...rest } = model;
  return civility === '' ? null : { ...rest, civility };
}

/** Narrowing function: a `400` body from our API looks like `{ message, errors: { field: text } }`. */
function isValidationErrorBody(body: unknown): body is ValidationErrorBody {
  return (
    typeof body === 'object' &&
    body !== null &&
    'errors' in body &&
    typeof body.errors === 'object' &&
    body.errors !== null
  );
}

/** Create AND edit form: the route decides (`/consumers/new` or `/consumers/:id`). */
@Component({
  imports: [
    Autofocus,
    FormField,
    FormRoot,
    MatButton,
    MatError,
    MatFormField,
    MatInput,
    MatLabel,
    MatProgressBar,
    MatRadioButton,
    MatRadioGroup,
    RouterLink,
  ],
  selector: 'crm-consumer-form',
  styleUrl: './consumer-form.scss',
  templateUrl: './consumer-form.html',
})
export class ConsumerForm {
  /** Bound to the `:id` route parameter by `withComponentInputBinding()`. `undefined` in create mode. */
  readonly id = input<string>();

  private readonly api = inject(ConsumerApi);
  private readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly isEdit = computed(() => this.id() !== undefined);

  /** Loads the consumer to edit. Stays idle (no request) in create mode. */
  protected readonly consumer = this.api.byIdResource(this.id);

  protected readonly notFound = computed(() => {
    const error = this.consumer.error();
    return error instanceof HttpErrorResponse && error.status === 404;
  });

  /**
   * The form's model: blank in create mode, a copy of the loaded consumer in edit mode.
   * A `linkedSignal` is writable (the form writes to it as the user types) and is recomputed
   * from the server data whenever the loaded consumer changes.
   */
  private readonly model = linkedSignal<ConsumerFormModel>(() => {
    // `value()` THROWS while the resource is in error state: always guard it with `hasValue()`.
    const loaded = this.consumer.hasValue() ? this.consumer.value() : undefined;
    return loaded ? toModel(loaded) : emptyModel();
  });

  protected readonly consumerForm = form(
    this.model,
    (path) => {
      required(path.civility, { message: 'La civilité est obligatoire.' });
      required(path.firstname, { message: 'Le prénom est obligatoire.' });
      minLength(path.firstname, 2, { message: 'Le prénom doit contenir au moins 2 caractères.' });
      required(path.lastname, { message: 'Le nom est obligatoire.' });
      minLength(path.lastname, 2, { message: 'Le nom doit contenir au moins 2 caractères.' });
      required(path.email, { message: "L'adresse e-mail est obligatoire." });
      email(path.email, { message: "Cette adresse e-mail n'est pas valide." });
      // The phone number is optional: an empty value is accepted by `pattern`.
      pattern(path.phone, PHONE_PATTERN, {
        message: 'Saisissez 10 chiffres (ex. 01 23 45 67 89).',
      });
    },
    { submission: { action: () => this.save() } },
  );

  private async save(): Promise<TreeValidationResult> {
    const payload = toPayload(this.model());
    if (payload === null) {
      // Cannot happen (the `required` rule blocks the submission), but it narrows the type for TypeScript.
      return {
        kind: 'required',
        message: 'La civilité est obligatoire.',
        fieldTree: this.consumerForm.civility,
      };
    }

    const id = this.id();
    try {
      await firstValueFrom(
        id === undefined ? this.api.create(payload) : this.api.update(Number(id), payload),
      );
    } catch (error) {
      return this.toFormErrors(error);
    }

    this.snackBar.open(id === undefined ? 'Client créé.' : 'Client enregistré.', 'OK', {
      duration: SNACK_BAR_DURATION_MS,
    });
    await this.router.navigate(['/consumers']);
    return undefined;
  }

  /** Turns an HTTP failure into form errors displayed next to the right fields. */
  private toFormErrors(error: unknown): TreeValidationResult {
    if (
      error instanceof HttpErrorResponse &&
      error.status === 400 &&
      isValidationErrorBody(error.error)
    ) {
      const { errors } = error.error;
      return FIELDS.flatMap((field) => {
        const message = errors[field];
        return message === undefined
          ? []
          : [{ kind: 'server', message, fieldTree: this.consumerForm[field] }];
      });
    }
    if (error instanceof HttpErrorResponse && error.status === 404) {
      return { kind: 'not-found', message: "Ce client n'existe plus." };
    }
    return { kind: 'server', message: "L'enregistrement a échoué. Réessayez plus tard." };
  }
}
