import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { Store } from './store.js';

const root = fileURLToPath(new URL('..', import.meta.url));

const port = Number(process.env.PORT ?? 3000);
const jwtSecret = process.env.JWT_SECRET ?? 'dev-only-secret-change-me';
const tokenTtl = process.env.TOKEN_TTL ?? '1h';
const corsOrigin = process.env.CORS_ORIGIN ?? 'http://localhost:4200';

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}

// The working database (data/db.json) is created from data/seed.json on first start.
// Run `npm run reset` to get the original data back.
const store = new Store(`${root}data/db.json`);
await store.load({ seedFile: `${root}data/seed.json` });

const app = createApp({ store, jwtSecret, tokenTtl, corsOrigin });

app.listen(port, () => {
  console.log(`CRM API listening on http://localhost:${port} (token TTL: ${tokenTtl})`);
});
