import { copyFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));

await copyFile(`${root}data/seed.json`, `${root}data/db.json`);
console.log('data/db.json restored from data/seed.json');
