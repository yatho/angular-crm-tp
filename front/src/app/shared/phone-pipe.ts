import { Pipe, PipeTransform } from '@angular/core';

/**
 * Formats a French phone number: `0123456789` -> `01 23 45 67 89`.
 * Anything that is not a 10-digit number is returned untouched (the pipe never hides data).
 *
 * The pipe is pure (default): it only runs again when its input changes.
 */
@Pipe({
  name: 'phone',
})
export class PhonePipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) {
      return '';
    }
    const digits = value.replace(/\D/g, '');
    return digits.length === 10 ? digits.replace(/(\d{2})(?=\d)/g, '$1 ') : value;
  }
}
