import { PhonePipe } from './phone-pipe';

describe('PhonePipe', () => {
  const pipe = new PhonePipe();

  it.each([
    ['0123456789', '01 23 45 67 89'],
    ['01 23 45 67 89', '01 23 45 67 89'],
    ['01.23.45.67.89', '01 23 45 67 89'],
  ])('formats %s', (input, expected) => {
    expect(pipe.transform(input)).toBe(expected);
  });

  it.each([null, undefined, ''])('returns an empty string for %s', (input) => {
    expect(pipe.transform(input)).toBe('');
  });

  it('leaves values that are not a 10-digit number untouched', () => {
    expect(pipe.transform('+33 1 23 45 67 89')).toBe('+33 1 23 45 67 89');
    expect(pipe.transform('12345')).toBe('12345');
  });
});
