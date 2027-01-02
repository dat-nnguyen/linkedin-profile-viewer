import { beforeEach, expect, it, vi } from "vitest";
import { createMemcachedProfileCache } from "../../src/cache/memcached-profile-cache.ts";
import type { ProfileResponse } from "../../src/profile.schema.ts";
import { exampleProfile } from "../helpers/profile-cache-fixtures.ts";

const { create, get, set } = vi.hoisted(() => ({
  create: vi.fn(),
  get: vi.fn(),
  set: vi.fn(),
}));
vi.mock("memjs", () => ({ Client: { create } }));

const response: ProfileResponse = {
  data: exampleProfile,
  metadata: {
    source: "test-stub",
    fetchedAt: "2027-01-02T00:00:00.000Z",
    cached: false,
    completeness: "complete",
    unavailableFields: ["photoUrl"],
  },
};

beforeEach(() => {
  vi.resetAllMocks();
  create.mockReturnValue({ get, set });
});

it("reads and decodes a cached profile", async () => {
  get.mockResolvedValue({ value: Buffer.from(JSON.stringify(response)), flags: null });
  const cache = createMemcachedProfileCache("127.0.0.1:11211");

  await expect(cache.get("test-key")).resolves.toEqual(response);
  expect(create).toHaveBeenCalledWith("127.0.0.1:11211", expect.objectContaining({ retries: 0 }));
});

it("returns null on a Memcached miss", async () => {
  get.mockResolvedValue({ value: null, flags: null });
  const cache = createMemcachedProfileCache("127.0.0.1:11211");

  await expect(cache.get("test-key")).resolves.toBeNull();
});

it("writes the serialized profile with the requested TTL in seconds", async () => {
  set.mockResolvedValue(true);
  const cache = createMemcachedProfileCache("127.0.0.1:11211");

  await cache.set("test-key", response, 3_600);

  expect(set).toHaveBeenCalledExactlyOnceWith("test-key", JSON.stringify(response), { expires: 3_600 });
});
