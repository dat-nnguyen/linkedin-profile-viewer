import request from "supertest";
import { vi } from "vitest";
import { createApp } from "../../src/app.ts";
import type { Profile } from "../../src/profile.schema.ts";
import type { ProfileProvider } from "../../src/providers/profile-provider.ts";
import type { ProfileResponse } from "../../src/services/profile-service.ts";

interface ProfileCache {
  get(key: string): Promise<ProfileResponse | null>;
  set(key: string, response: ProfileResponse, ttlSeconds: number): Promise<void>;
}

export const profileUrl = "https://www.linkedin.com/in/example";
export const exampleProfile = {
  profileUrl,
  fullName: "Example Person",
  headline: "Software Engineer",
  photoUrl: null,
  experience: [],
  education: [],
  skills: ["TypeScript"],
} satisfies Profile;

/** The app signature the cache implementation will expose. */
export const createAppWithCache: (
  provider: ProfileProvider,
  cache: ProfileCache,
) => ReturnType<typeof createApp> = createApp;

export function createProvider() {
  return {
    source: "test-stub",
    lookup: vi.fn<ProfileProvider["lookup"]>().mockResolvedValue(exampleProfile),
  };
}

/** A test double with a controllable clock for cache expiry. */
export function createMemoryCache(now = Date.now) {
  const entries = new Map<string, { response: ProfileResponse; expiresAt: number }>();

  return {
    get: vi.fn<ProfileCache["get"]>(async (key) => {
      const entry = entries.get(key);
      return entry && entry.expiresAt > now() ? entry.response : null;
    }),
    set: vi.fn<ProfileCache["set"]>(async (key, response, ttlSeconds) => {
      entries.set(key, { response, expiresAt: now() + ttlSeconds * 1000 });
    }),
  };
}

export function postLookup(app: ReturnType<typeof createApp>, url = profileUrl) {
  return request(app).post("/api/profiles/lookup").send({ url });
}
