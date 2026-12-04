import { copyFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname } from 'node:path';

/**
 * Tiny JSON file store. The whole database lives in memory and is flushed to disk
 * (atomically: write to a temp file, then rename) after every mutation.
 * Good enough for a training back-end, NOT a production database.
 */
export class Store {
  #file;
  #data = { users: [], consumers: [] };
  #writeQueue = Promise.resolve();

  constructor(file) {
    this.#file = file;
  }

  async load({ seedFile } = {}) {
    if (!existsSync(this.#file)) {
      if (!seedFile) {
        throw new Error(`Database file not found: ${this.#file}`);
      }
      await mkdir(dirname(this.#file), { recursive: true });
      await copyFile(seedFile, this.#file);
    }
    this.#data = JSON.parse(await readFile(this.#file, 'utf8'));
  }

  get users() {
    return this.#data.users;
  }

  get consumers() {
    return this.#data.consumers;
  }

  nextConsumerId() {
    return this.#data.consumers.reduce((max, c) => Math.max(max, c.id), 0) + 1;
  }

  /** Persist the in-memory state. Writes are serialised so they cannot interleave. */
  save() {
    this.#writeQueue = this.#writeQueue.then(async () => {
      const tmp = `${this.#file}.tmp`;
      await writeFile(tmp, JSON.stringify(this.#data, null, 2));
      await rename(tmp, this.#file);
    });
    return this.#writeQueue;
  }
}
