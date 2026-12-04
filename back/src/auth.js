import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';

const KEY_LENGTH = 32;

/**
 * Hash a password with scrypt. Result format: `<salt hex>:<hash hex>`.
 * Never store passwords in clear text, even in a training back-end.
 */
export function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEY_LENGTH);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

export function verifyPassword(password, stored) {
  const [saltHex, hashHex] = stored.split(':');
  if (!saltHex || !hashHex) {
    return false;
  }
  const expected = Buffer.from(hashHex, 'hex');
  const actual = scryptSync(password, Buffer.from(saltHex, 'hex'), KEY_LENGTH);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export function signToken(user, { secret, ttl }) {
  return jwt.sign({ sub: String(user.id), email: user.email }, secret, { expiresIn: ttl });
}

/**
 * Express middleware rejecting every request without a valid, non-expired Bearer token.
 * `jwt.verify` is used in its synchronous form: it THROWS on an invalid token.
 * (With a callback it would not throw, and a bad token could slip through.)
 */
export function requireAuth({ secret }) {
  return (req, res, next) => {
    const header = req.headers.authorization ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      res.status(401).json({ message: 'Missing bearer token' });
      return;
    }
    try {
      req.auth = jwt.verify(token, secret);
      next();
    } catch (error) {
      const message = error instanceof jwt.TokenExpiredError ? 'Token expired' : 'Invalid token';
      res.status(401).json({ message });
    }
  };
}
