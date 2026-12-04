// Regenerates data/seed.json. The seed is committed, so you only need this script
// if you want different sample data. Consumers are deterministic (fixed faker seed);
// password hashes use a random salt, so they differ between two runs.
import { faker } from '@faker-js/faker/locale/fr';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { hashPassword } from '../src/auth.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const CONSUMER_COUNT = 200;

faker.seed(2026);
// Fixed reference date so that `createdAt` values do not change between two runs.
faker.setDefaultRefDate(new Date('2026-01-01T00:00:00Z'));

const users = [
  { id: 1, name: 'Alice Admin', email: 'alice@crm.test', passwordHash: hashPassword('alice') },
  { id: 2, name: 'Bob Manager', email: 'bob@crm.test', passwordHash: hashPassword('bob') },
];

const consumers = Array.from({ length: CONSUMER_COUNT }, (_, index) => {
  // Pick the sex first so that civility and first name are consistent.
  const sex = faker.helpers.arrayElement(['male', 'female']);
  const firstname = faker.person.firstName(sex);
  const lastname = faker.person.lastName();
  const createdAt = faker.date.past({ years: 3 }).getTime();
  return {
    id: index + 1,
    civility: sex === 'male' ? 'M.' : 'Mme',
    firstname,
    lastname,
    email: faker.internet.email({ firstName: firstname, lastName: lastname, provider: 'example.test' }).toLowerCase(),
    phone: `0${faker.number.int({ min: 1, max: 9 })}${faker.string.numeric(8)}`,
    createdAt,
    updatedAt: createdAt,
  };
});

await writeFile(`${root}data/seed.json`, `${JSON.stringify({ users, consumers }, null, 2)}\n`);
console.log(`data/seed.json written: ${users.length} users, ${consumers.length} consumers`);
