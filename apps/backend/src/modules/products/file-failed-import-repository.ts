import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import type { FailedProductImport, FailedProductImportRepository } from './types.js';

interface FailedImportStore {
  version: 1;
  failures: FailedProductImport[];
}

const emptyStore = (): FailedImportStore => ({ version: 1, failures: [] });

export class FileFailedProductImportRepository implements FailedProductImportRepository {
  private writeQueue = Promise.resolve();

  public constructor(private readonly path: string) {}

  public async record(failure: FailedProductImport): Promise<void> {
    const operation = this.writeQueue.then(async () => {
      const store = await this.readStore();
      store.failures.push(structuredClone(failure));
      await this.writeStore(store);
    });
    this.writeQueue = operation.catch(() => undefined);
    await operation;
  }

  private async readStore(): Promise<FailedImportStore> {
    try {
      const parsed: unknown = JSON.parse(await readFile(this.path, 'utf8'));
      if (!this.isFailedImportStore(parsed)) {
        throw new Error(`Invalid failed import store at ${this.path}`);
      }
      return parsed;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return emptyStore();
      throw error;
    }
  }

  private async writeStore(store: FailedImportStore): Promise<void> {
    await mkdir(dirname(this.path), { recursive: true });
    const temporaryPath = `${this.path}.tmp`;
    await writeFile(temporaryPath, `${JSON.stringify(store, null, 2)}\n`, 'utf8');
    await rename(temporaryPath, this.path);
  }

  private isFailedImportStore(value: unknown): value is FailedImportStore {
    return (
      typeof value === 'object' &&
      value !== null &&
      'version' in value &&
      value.version === 1 &&
      'failures' in value &&
      Array.isArray(value.failures)
    );
  }
}
