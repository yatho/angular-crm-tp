import cors from 'cors';
import express from 'express';
import { requireAuth, signToken, verifyPassword } from './auth.js';
import { validateConsumer } from './validation.js';

/** Lower-case and strip accents so that "Hélène" matches "helene". */
const normalize = (text) =>
  String(text)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

const parsePositiveInt = (value) => {
  const parsed = Number.parseInt(String(value), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
};

/**
 * Build the Express application.
 * Dependencies are injected so the app can be tested with a temporary store.
 *
 * @param {{ store: import('./store.js').Store, jwtSecret: string, tokenTtl: string, corsOrigin: string }} options
 */
export function createApp({ store, jwtSecret, tokenTtl, corsOrigin }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: corsOrigin, exposedHeaders: ['X-Total-Count'] }));
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ message: 'email and password are required' });
      return;
    }
    const user = store.users.find((u) => u.email === email.trim().toLowerCase());
    // Same answer whether the account is unknown or the password is wrong (no user enumeration).
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ message: 'Invalid credentials' });
      return;
    }
    res.json({
      token: signToken(user, { secret: jwtSecret, ttl: tokenTtl }),
      user: { id: user.id, email: user.email, name: user.name },
    });
  });

  const consumers = express.Router();
  consumers.use(requireAuth({ secret: jwtSecret }));

  consumers.get('/', (req, res) => {
    const query = typeof req.query.q === 'string' ? normalize(req.query.q.trim()) : '';
    const filtered = query
      ? store.consumers.filter((c) =>
          normalize(`${c.firstname} ${c.lastname} ${c.email}`).includes(query),
        )
      : store.consumers;

    // Optional pagination, json-server style: `_page` (1-based) and `_limit`.
    const limit = parsePositiveInt(req.query._limit);
    const page = parsePositiveInt(req.query._page) ?? 1;
    const items = limit ? filtered.slice((page - 1) * limit, page * limit) : filtered;

    res.set('X-Total-Count', String(filtered.length));
    res.json(items);
  });

  consumers.get('/:id', (req, res) => {
    const consumer = store.consumers.find((c) => c.id === Number(req.params.id));
    if (!consumer) {
      res.status(404).json({ message: 'Consumer not found' });
      return;
    }
    res.json(consumer);
  });

  consumers.post('/', async (req, res) => {
    const { value, errors } = validateConsumer(req.body);
    if (errors) {
      res.status(400).json({ message: 'Validation failed', errors });
      return;
    }
    const now = Date.now();
    const consumer = { id: store.nextConsumerId(), ...value, createdAt: now, updatedAt: now };
    store.consumers.push(consumer);
    await store.save();
    res.status(201).location(`/consumers/${consumer.id}`).json(consumer);
  });

  consumers.put('/:id', async (req, res) => {
    const index = store.consumers.findIndex((c) => c.id === Number(req.params.id));
    if (index === -1) {
      res.status(404).json({ message: 'Consumer not found' });
      return;
    }
    const { value, errors } = validateConsumer(req.body);
    if (errors) {
      res.status(400).json({ message: 'Validation failed', errors });
      return;
    }
    const current = store.consumers[index];
    // id and createdAt are owned by the server: the client cannot change them.
    const updated = { ...current, ...value, updatedAt: Date.now() };
    store.consumers[index] = updated;
    await store.save();
    res.json(updated);
  });

  consumers.delete('/:id', async (req, res) => {
    const index = store.consumers.findIndex((c) => c.id === Number(req.params.id));
    if (index === -1) {
      res.status(404).json({ message: 'Consumer not found' });
      return;
    }
    store.consumers.splice(index, 1);
    await store.save();
    res.status(204).end();
  });

  app.use('/consumers', consumers);

  app.use((_req, res) => {
    res.status(404).json({ message: 'Not found' });
  });

  // Express 5 forwards errors thrown in async handlers here.
  // eslint-disable-next-line no-unused-vars
  app.use((error, _req, res, _next) => {
    if (error?.type === 'entity.parse.failed') {
      res.status(400).json({ message: 'Malformed JSON body' });
      return;
    }
    console.error(error);
    res.status(500).json({ message: 'Internal server error' });
  });

  return app;
}
