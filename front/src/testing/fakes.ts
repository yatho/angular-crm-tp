import { User } from '../app/core/auth/auth.models';
import { Consumer } from '../app/features/consumers/consumer.model';

const base64Url = (value: object): string =>
  btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

/**
 * Builds an unsigned JWT-shaped string whose `exp` claim is `expiresInSeconds` from now
 * (negative = already expired). Good enough for the front-end, which never verifies signatures.
 */
export function fakeJwt(expiresInSeconds: number): string {
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  return `${base64Url({ alg: 'HS256', typ: 'JWT' })}.${base64Url({ sub: '1', exp })}.signature`;
}

export const fakeUser: User = { id: 1, email: 'alice@crm.test', name: 'Alice Admin' };

export function fakeConsumer(overrides: Partial<Consumer> = {}): Consumer {
  return {
    id: 1,
    civility: 'Mme',
    firstname: 'Ada',
    lastname: 'Lovelace',
    email: 'ada@example.test',
    phone: '0123456789',
    createdAt: Date.UTC(2025, 5, 15, 12),
    updatedAt: Date.UTC(2025, 5, 15, 12),
    ...overrides,
  };
}
