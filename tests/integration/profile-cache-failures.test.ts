import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app.ts";
import {
  createMemoryCache,
  createProvider,
  exampleProfile,
  postLookup,
  profileUrl,
} from "../helpers/profile-cache-fixtures.ts";

describe("Profile cache failure handling", () => {
  it("skips the cache and provider for an invalid URL", async () => {
    const provider = createProvider();
    const cache = createMemoryCache();
    const app = createApp(provider, cache);

    await postLookup(app, "https://example.test/in/example").expect(400, {
      error: { code: "INVALID_URL" },
    });

    expect(cache.get).not.toHaveBeenCalled();
    expect(cache.set).not.toHaveBeenCalled();
    expect(provider.lookup).not.toHaveBeenCalled();
  });

  it("returns a fresh profile when cache reads and writes fail", async () => {
    const provider = createProvider();
    const cache = createMemoryCache();
    cache.get.mockRejectedValue(new Error("Cache read failed"));
    cache.set.mockRejectedValue(new Error("Cache write failed"));
    const app = createApp(provider, cache);

    const response = await postLookup(app).expect(200);

    expect(response.body.data).toEqual(exampleProfile);
    expect(response.body.metadata.cached).toBe(false);
    expect(provider.lookup).toHaveBeenCalledExactlyOnceWith(profileUrl);
    expect(cache.get).toHaveBeenCalledTimes(1);
    expect(cache.set).toHaveBeenCalledTimes(1);
  });

  it("returns a fresh profile when cache operations do not respond", async () => {
    const provider = createProvider();
    const cache = createMemoryCache();
    cache.get.mockImplementation(() => new Promise(() => {}));
    cache.set.mockImplementation(() => new Promise<void>(() => {}));
    const app = createApp(provider, cache);

    const response = await postLookup(app).timeout({ deadline: 2_000 }).expect(200);

    expect(response.body.data).toEqual(exampleProfile);
    expect(response.body.metadata.cached).toBe(false);
    expect(provider.lookup).toHaveBeenCalledExactlyOnceWith(profileUrl);
  });

  it("does not cache a failed provider lookup", async () => {
    const provider = createProvider();
    provider.lookup.mockRejectedValueOnce(new Error("Source unavailable"));
    const cache = createMemoryCache();
    const app = createApp(provider, cache);

    await postLookup(app).expect(503, { error: { code: "SOURCE_UNAVAILABLE" } });
    expect(cache.set).not.toHaveBeenCalled();

    const retry = await postLookup(app).expect(200);
    expect(retry.body.metadata.cached).toBe(false);
    expect(provider.lookup).toHaveBeenCalledTimes(2);
    expect(cache.set).toHaveBeenCalledTimes(1);
  });

  it.each([
    { label: "a different profile", data: { ...exampleProfile, profileUrl: "https://www.linkedin.com/in/different" } },
    { label: "a malformed profile", data: { ...exampleProfile, fullName: 42 } },
  ])("rejects a cached result for $label", async ({ data }) => {
    const provider = createProvider();
    const cache = createMemoryCache();
    cache.get.mockResolvedValueOnce({
      data,
      metadata: {
        source: provider.source,
        fetchedAt: "2026-12-31T00:00:00.000Z",
        cached: false,
        completeness: "complete",
        unavailableFields: ["photoUrl"],
      },
    });
    const app = createApp(provider, cache);

    const response = await postLookup(app).expect(200);

    expect(response.body.data.profileUrl).toBe(profileUrl);
    expect(response.body.metadata.cached).toBe(false);
    expect(provider.lookup).toHaveBeenCalledExactlyOnceWith(profileUrl);
    expect(cache.get).toHaveBeenCalledTimes(1);
  });
});
