import request from "supertest";
import { vi } from "vitest";
import type { createApp } from "../../src/app.ts";
import type { ProfileCache } from "../../src/cache/profile-cache.ts";
import type { Profile } from "../../src/profile.schema.ts";
import type { ProfileProvider } from "../../src/providers/profile-provider.ts";
import type { ProfileResponse } from "../../src/services/profile-service.ts";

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
