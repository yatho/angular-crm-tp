import assert from 'node:assert/strict';
import { copyFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { Store } from '../src/store.js';

const seedFile = fileURLToPath(new URL('../data/seed.json', import.meta.url));
const JWT_SECRET = 'test-secret';

/** `server.close()` only takes a callback and waits for keep-alive sockets: close them explicitly. */
const closeServer = (server) =>
  new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  });

describe('CRM API', () => {
  let tempDir;
  let server;
  let baseUrl;
  let store;

  before(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'crm-api-'));
  });

  beforeEach(async () => {
    // Fresh database and fresh server for every test: tests never depend on each other.
    if (server) {
      await closeServer(server);
    }
    await copyFile(seedFile, join(tempDir, 'db.json'));
    store = new Store(join(tempDir, 'db.json'));
    await store.load();
    const app = createApp({
      store,
      jwtSecret: JWT_SECRET,
      tokenTtl: '1h',
      corsOrigin: 'http://localhost:4200',
    });
    await new Promise((resolve) => {
      server = app.listen(0, resolve);
    });
    baseUrl = `http://localhost:${server.address().port}`;
  });

  after(async () => {
    if (server) {
      await closeServer(server);
    }
    await rm(tempDir, { recursive: true, force: true });
  });

  const login = async () => {
    const response = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alice@crm.test', password: 'alice' }),
    });
    const { token } = await response.json();
    return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  };

  describe('POST /auth/login', () => {
    it('returns a token and the user for valid credentials', async () => {
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'alice@crm.test', password: 'alice' }),
      });
      assert.equal(response.status, 200);
      const body = await response.json();
      assert.equal(body.user.email, 'alice@crm.test');
      assert.equal(jwt.verify(body.token, JWT_SECRET).email, 'alice@crm.test');
      assert.equal(body.user.passwordHash, undefined, 'password hash must never be returned');
    });

    it('rejects a wrong password with 401', async () => {
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'alice@crm.test', password: 'nope' }),
      });
      assert.equal(response.status, 401);
    });

    it('rejects an unknown account with 401', async () => {
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'ghost@crm.test', password: 'x' }),
      });
      assert.equal(response.status, 401);
    });

    it('rejects a body without credentials with 400', async () => {
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      assert.equal(response.status, 400);
    });
  });

  describe('authentication of /consumers', () => {
    it('returns 401 without token', async () => {
      const response = await fetch(`${baseUrl}/consumers`);
      assert.equal(response.status, 401);
    });

    it('returns 401 for a garbage token (it must NOT be accepted)', async () => {
      const response = await fetch(`${baseUrl}/consumers`, {
        headers: { Authorization: 'Bearer not-a-real-token' },
      });
      assert.equal(response.status, 401);
    });

    it('returns 401 for a token signed with another secret', async () => {
      const forged = jwt.sign({ sub: '1' }, 'another-secret');
      const response = await fetch(`${baseUrl}/consumers`, {
        headers: { Authorization: `Bearer ${forged}` },
      });
      assert.equal(response.status, 401);
    });

    it('returns 401 for an expired token', async () => {
      const expired = jwt.sign({ sub: '1' }, JWT_SECRET, { expiresIn: -10 });
      const response = await fetch(`${baseUrl}/consumers`, {
        headers: { Authorization: `Bearer ${expired}` },
      });
      assert.equal(response.status, 401);
      assert.equal((await response.json()).message, 'Token expired');
    });
  });

  describe('GET /consumers', () => {
    it('lists consumers with the total count in X-Total-Count', async () => {
      const response = await fetch(`${baseUrl}/consumers`, { headers: await login() });
      assert.equal(response.status, 200);
      const items = await response.json();
      assert.equal(Number(response.headers.get('X-Total-Count')), items.length);
      assert.ok(items.length >= 100);
    });

    it('paginates with _page and _limit while keeping the total', async () => {
      const headers = await login();
      const first = await fetch(`${baseUrl}/consumers?_page=1&_limit=10`, { headers });
      const second = await fetch(`${baseUrl}/consumers?_page=2&_limit=10`, { headers });
      const firstItems = await first.json();
      const secondItems = await second.json();
      assert.equal(firstItems.length, 10);
      assert.equal(secondItems.length, 10);
      assert.notEqual(firstItems[0].id, secondItems[0].id);
      assert.equal(first.headers.get('X-Total-Count'), String(store.consumers.length));
    });

    it('filters with q, ignoring case and accents', async () => {
      const headers = await login();
      const target = store.consumers.find((c) => /[éèêëàâîïôùç]/i.test(c.lastname)) ?? store.consumers[0];
      const accentFree = target.lastname.normalize('NFD').replace(/\p{Diacritic}/gu, '').toUpperCase();
      const response = await fetch(`${baseUrl}/consumers?q=${encodeURIComponent(accentFree)}`, { headers });
      const items = await response.json();
      assert.ok(items.some((c) => c.id === target.id));
      assert.equal(Number(response.headers.get('X-Total-Count')), items.length);
    });
  });

  describe('consumer CRUD', () => {
    const newConsumer = {
      civility: 'Mme',
      firstname: 'Ada',
      lastname: 'Lovelace',
      email: 'ADA@example.test',
      phone: '01 23 45 67 89',
    };

    it('creates a consumer (201) and normalises the payload', async () => {
      const headers = await login();
      const response = await fetch(`${baseUrl}/consumers`, {
        method: 'POST',
        headers,
        body: JSON.stringify(newConsumer),
      });
      assert.equal(response.status, 201);
      const created = await response.json();
      assert.equal(created.email, 'ada@example.test');
      assert.equal(created.phone, '0123456789');
      assert.equal(created.createdAt, created.updatedAt);
      const fetched = await fetch(`${baseUrl}/consumers/${created.id}`, { headers });
      assert.equal(fetched.status, 200);
    });

    it('rejects an invalid payload with 400 and field errors', async () => {
      const response = await fetch(`${baseUrl}/consumers`, {
        method: 'POST',
        headers: await login(),
        body: JSON.stringify({ civility: 'X', firstname: '', email: 'nope' }),
      });
      assert.equal(response.status, 400);
      const { errors } = await response.json();
      assert.deepEqual(Object.keys(errors).sort(), ['civility', 'email', 'firstname', 'lastname']);
    });

    it('updates a consumer and keeps id and createdAt (PUT)', async () => {
      const headers = await login();
      const created = await (
        await fetch(`${baseUrl}/consumers`, { method: 'POST', headers, body: JSON.stringify(newConsumer) })
      ).json();

      await new Promise((resolve) => setTimeout(resolve, 5));
      const response = await fetch(`${baseUrl}/consumers/${created.id}`, {
        method: 'PUT',
        headers,
        // Malicious client trying to overwrite server-owned fields:
        body: JSON.stringify({ ...newConsumer, lastname: 'King', id: 9999, createdAt: 1 }),
      });
      assert.equal(response.status, 200);
      const updated = await response.json();
      assert.equal(updated.id, created.id);
      assert.equal(updated.createdAt, created.createdAt);
      assert.equal(updated.lastname, 'King');
      assert.ok(updated.updatedAt > created.updatedAt);
    });

    it('returns 404 when updating or reading an unknown consumer', async () => {
      const headers = await login();
      const put = await fetch(`${baseUrl}/consumers/987654`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(newConsumer),
      });
      const get = await fetch(`${baseUrl}/consumers/987654`, { headers });
      assert.equal(put.status, 404);
      assert.equal(get.status, 404);
    });

    it('deletes a consumer (204) then returns 404', async () => {
      const headers = await login();
      const before = store.consumers.length;
      const response = await fetch(`${baseUrl}/consumers/1`, { method: 'DELETE', headers });
      assert.equal(response.status, 204);
      assert.equal(store.consumers.length, before - 1);
      const again = await fetch(`${baseUrl}/consumers/1`, { method: 'DELETE', headers });
      assert.equal(again.status, 404);
    });

    it('answers 400 to malformed JSON', async () => {
      const response = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{ not json',
      });
      assert.equal(response.status, 400);
    });
  });
});
