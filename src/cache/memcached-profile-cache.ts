import { Client } from "memjs";
import type { ProfileCache } from "./profile-cache.ts";

/**
 * Creates a Cache-Aside adapter for a private Memcached endpoint.
 *
 * @param server - The private Memcached address
 * @returns The JSON cache adapter used by the lookup service.
 */
export function createMemcachedProfileCache(server: string): ProfileCache {
  const client = Client.create(server, {
    timeout: 0.2,
    conntimeout: 0.2,
    retries: 0,
    logger: { log: () => undefined },
  });

  return {
    async get(key) {
      const { value } = await client.get(key);
      return value ? JSON.parse(value.toString("utf8")) : null;
    },
    async set(key, response, ttlSeconds) {
      await client.set(key, JSON.stringify(response), { expires: ttlSeconds });
    },
  };
}
