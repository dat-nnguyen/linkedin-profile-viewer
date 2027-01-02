import type { ProfileResponse } from "../profile.schema.ts";

export const profileCacheTtlSeconds = 3_600;

export interface ProfileCache {
  /** Reads an untrusted stored value, with null representing a cache miss. */
  get(key: string): Promise<unknown>;
  set(key: string, response: ProfileResponse, ttlSeconds: number): Promise<void>;
}

const cacheTimeoutMs = 250;

/**
 * Runs a cache operation within the lookup's cache time budget.
 *
 * @param operation - The cache read or write to attempt.
 * @returns The result, or undefined after an error or timeout.
 */
export async function tryCacheOperation<T>(
  operation: () => Promise<T>,
): Promise<T | undefined> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operation(),
      new Promise<undefined>((resolve) => {
        timer = setTimeout(resolve, cacheTimeoutMs, undefined);
      }),
    ]);
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
  }
}
