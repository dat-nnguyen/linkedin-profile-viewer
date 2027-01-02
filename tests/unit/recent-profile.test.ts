import { expect, it } from "vitest";
import { rememberRecentProfile, restoreRecentProfile } from "../../client/src/recent-profile.ts";
import type { ProfileResponse } from "../../src/profile.schema.ts";
import { exampleProfile } from "../helpers/profile-cache-fixtures.ts";

const now = Date.parse("2027-01-02T00:00:00.000Z");
const hour = 3_600_000;
const response: ProfileResponse = {
  data: exampleProfile,
  metadata: {
    source: "test-stub",
    fetchedAt: new Date(now).toISOString(),
    cached: false,
    completeness: "complete",
    unavailableFields: ["photoUrl"],
    cacheExpiresAt: new Date(now + hour).toISOString(),
  },
};

function createSessionStore() {
  const stored = new Map<string, string>();
  return {
    stored,
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  };
}

it("keeps only the most recent successful profile", () => {
  const storage = createSessionStore();
  const latest = { ...response, data: { ...exampleProfile, fullName: "Second Example" } };
  rememberRecentProfile(response, storage, now);
  rememberRecentProfile(latest, storage, now);

  expect(storage.stored.size).toBe(1);
  expect(restoreRecentProfile(storage, now + 1000)).toEqual(latest);
});

it("removes an expired profile without extending its expiry on restore", () => {
  const storage = createSessionStore();
  rememberRecentProfile(response, storage, now);

  expect(restoreRecentProfile(storage, now + hour - 1)).toEqual(response);
  expect(restoreRecentProfile(storage, now + hour)).toBeNull();
  expect(storage.stored.size).toBe(0);
});

it("clears the previous result when the response disallows local retention", () => {
  const storage = createSessionStore();
  rememberRecentProfile(response, storage, now);
  const disabled = { ...response, metadata: { ...response.metadata, cacheExpiresAt: undefined } };
  rememberRecentProfile(disabled, storage, now);

  expect(restoreRecentProfile(storage, now)).toBeNull();
  expect(storage.stored.size).toBe(0);
});

it("removes malformed records from tab storage", () => {
  const storage = createSessionStore();
  rememberRecentProfile(response, storage, now);
  const [key] = storage.stored.keys();
  storage.setItem(key, "invalid-json");

  expect(restoreRecentProfile(storage, now)).toBeNull();
  expect(storage.stored.size).toBe(0);
});
