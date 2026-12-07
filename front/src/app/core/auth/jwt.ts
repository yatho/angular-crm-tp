/**
 * Read the expiration date (`exp` claim) of a JWT, in milliseconds since the epoch.
 *
 * The signature is NOT verified here: only the server can do that. The client only
 * reads `exp` to avoid sending a token it already knows is expired.
 *
 * @returns the expiration timestamp, or `null` if the token is malformed or has no `exp`.
 */
export function readTokenExpiry(token: string): number | null {
  const payload = token.split('.')[1];
  if (!payload) {
    return null;
  }
  try {
    // JWT uses base64url: swap the URL-safe characters back before decoding.
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const claims: unknown = JSON.parse(atob(base64));
    if (
      typeof claims === 'object' &&
      claims !== null &&
      'exp' in claims &&
      typeof claims.exp === 'number'
    ) {
      return claims.exp * 1000;
    }
    return null;
  } catch {
    return null;
  }
}
