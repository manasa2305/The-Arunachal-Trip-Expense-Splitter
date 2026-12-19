import { describe, it, expect } from 'vitest';
import { initializeDatabase, ensureDatabaseInitialized } from '../src/config/initDb.js';

describe('Database initialization', () => {
  it('runs concurrently without errors (advisory lock serializes it)', async () => {
    const runs = Array.from({ length: 5 }, () => initializeDatabase());
    await expect(Promise.all(runs)).resolves.toHaveLength(5);
  });

  it('ensureDatabaseInitialized shares one initialization per process', async () => {
    const first = ensureDatabaseInitialized();
    const second = ensureDatabaseInitialized();
    expect(second).toBe(first);
    await expect(first).resolves.toBeUndefined();
  });
});
