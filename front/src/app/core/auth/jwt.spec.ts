import { fakeJwt } from '../../../testing/fakes';
import { readTokenExpiry } from './jwt';

describe('readTokenExpiry', () => {
  it('returns the exp claim in milliseconds', () => {
    const expiry = readTokenExpiry(fakeJwt(3600));
    expect(expiry).not.toBeNull();
    expect(expiry! - Date.now()).toBeGreaterThan(3_590_000);
    expect(expiry! - Date.now()).toBeLessThanOrEqual(3_600_000);
  });

  it('returns null for a token that is not a JWT', () => {
    expect(readTokenExpiry('not-a-jwt')).toBeNull();
    expect(readTokenExpiry('')).toBeNull();
  });

  it('returns null when the payload is not valid base64 JSON', () => {
    expect(readTokenExpiry('aaa.%%%.ccc')).toBeNull();
  });

  it('returns null when the payload has no numeric exp', () => {
    const payload = btoa(JSON.stringify({ sub: '1' }));
    expect(readTokenExpiry(`h.${payload}.s`)).toBeNull();
    const stringExp = btoa(JSON.stringify({ exp: '123' }));
    expect(readTokenExpiry(`h.${stringExp}.s`)).toBeNull();
  });
});
