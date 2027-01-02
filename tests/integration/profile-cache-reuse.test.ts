import { setTimeout as delay } from "node:timers/promises";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app.ts";
import {
  createMemoryCache,
  createProvider,
  exampleProfile,
  postLookup,
  profileUrl,
} from "../helpers/profile-cache-fixtures.ts";

describe("Profile cache reuse", () => {
  it("reuses a profile for equivalent URLs", async () => {
    const provider = createProvider();
    const cache = createMemoryCache();
    const app = createApp(provider, cache);

    const first = await postLookup(app, "https://linkedin.com/in/example/?trk=demo#about").expect(200);
    const second = await postLookup(app).expect(200);

    expect(first.body.metadata.cached).toBe(false);
    expect(first.body.metadata.cacheExpiresAt).toBeUndefined();
    expect(second.body.metadata.cached).toBe(true);
    expect(second.body.metadata.fetchedAt).toBe(first.body.metadata.fetchedAt);
    expect(second.body.data).toEqual(first.body.data);
    expect(provider.lookup).toHaveBeenCalledExactlyOnceWith(profileUrl);
  });

  it("lets the tab restore a cached profile only until the original expiry", async () => {
    const provider = createProvider();
    const app = createApp(provider, createMemoryCache(), true);

    const first = await postLookup(app).expect(200).expect("Cache-Control", "no-store");
    const second = await postLookup(app).expect(200);

    expect(second.body.metadata.cached).toBe(true);
    expect(second.body.metadata.cacheExpiresAt).toBe(first.body.metadata.cacheExpiresAt);
    expect(Date.parse(first.body.metadata.cacheExpiresAt) - Date.parse(first.body.metadata.fetchedAt))
      .toBe(3_600_000);
    expect(provider.lookup).toHaveBeenCalledExactlyOnceWith(profileUrl);
  });

  it("fetches the profile again after the original cache TTL expires", async () => {
    const provider = createProvider();
    let now = 0;
    const cache = createMemoryCache(() => now);
    const app = createApp(provider, cache);

    await postLookup(app).expect(200);
    now = 3_599_000;
    const beforeExpiry = await postLookup(app).expect(200);
    now = 3_600_000;
    const afterExpiry = await postLookup(app).expect(200);

    expect(beforeExpiry.body.metadata.cached).toBe(true);
    expect(afterExpiry.body.metadata.cached).toBe(false);
    expect(provider.lookup).toHaveBeenCalledTimes(2);
  });

  it("shares one provider call between overlapping lookups", async () => {
    const provider = createProvider();
    provider.lookup.mockImplementation(async () => {
      await delay(50);
      return exampleProfile;
    });
    const app = createApp(provider, createMemoryCache());

    const [first, second] = await Promise.all([
      postLookup(app).expect(200),
      postLookup(app, "https://linkedin.com/in/example/?trk=demo").expect(200),
    ]);

    expect(provider.lookup).toHaveBeenCalledExactlyOnceWith(profileUrl);
    expect(first.body.data).toEqual(second.body.data);
  });
});
