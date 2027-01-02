import { createHash } from "node:crypto";
import { profileCacheTtlSeconds, tryCacheOperation, type ProfileCache } from "../cache/profile-cache.ts";
import { ProfileResponseSchema, ProfileSchema, type Profile, type ProfileResponse } from "../profile.schema.ts";
import {
  ProfileProviderError,
  type ProfileProvider,
  type ProfileProviderErrorCode,
} from "../providers/profile-provider.ts";
import { normalizeProfileUrl } from "../validators/profile-url.ts";

export type ProfileLookupError =
  | "INVALID_URL"
  | "INVALID_SOURCE_RESPONSE"
  | "SOURCE_UNAVAILABLE"
  | ProfileProviderErrorCode;

export type { ProfileResponse } from "../profile.schema.ts";

type ProfileLookupResult =
  | { ok: true; response: ProfileResponse }
  | { ok: false; code: ProfileLookupError };

const nullableFields = [
  "headline",
  "photoUrl",
  "experience",
  "education",
  "skills",
] as const;

/**
 * Creates a lookup service with one set of in-flight requests per app instance.
 *
 * @param provider - The configured profile source.
 * @param cache - An optional cache for validated profile responses.
 * @returns A function that looks up an untrusted profile URL.
 */
export function createProfileLookup(
  provider?: ProfileProvider,
  cache?: ProfileCache,
) {
  const inFlight = new Map<string, Promise<ProfileLookupResult>>();

  return async function lookupProfile(input: unknown): Promise<ProfileLookupResult> {
    const profileUrl = typeof input === "string" ? normalizeProfileUrl(input) : null;
    if (!profileUrl) return { ok: false, code: "INVALID_URL" };
    if (!provider) return { ok: false, code: "SOURCE_UNAVAILABLE" };
    if (!cache) return fetchProfile(profileUrl.href, provider);

    const digest = createHash("sha256")
      .update(JSON.stringify([provider.source, profileUrl.href]))
      .digest("hex");
    const key = `linkedin-profile:v1:${digest}`;
    const pending = inFlight.get(key);
    if (pending) return pending;

    const lookup = lookupWithCache(key, profileUrl.href, provider, cache);
    inFlight.set(key, lookup);
    try {
      return await lookup;
    } finally {
      inFlight.delete(key);
    }
  };
}

async function lookupWithCache(
  key: string,
  profileUrl: string,
  provider: ProfileProvider,
  cache: ProfileCache,
): Promise<ProfileLookupResult> {
  const stored = await tryCacheOperation(() => cache.get(key));
  const cached = ProfileResponseSchema.safeParse(stored);
  if (
    cached.success &&
    cached.data.metadata.source === provider.source &&
    matchesProfileUrl(cached.data.data, profileUrl)
  ) {
    return {
      ok: true,
      response: {
        data: cached.data.data,
        metadata: { ...cached.data.metadata, cached: true },
      },
    };
  }

  const result = await fetchProfile(profileUrl, provider);
  if (result.ok) {
    await tryCacheOperation(() => cache.set(key, result.response, profileCacheTtlSeconds));
  }
  return result;
}

function matchesProfileUrl(profile: Profile, profileUrl: string) {
  return normalizeProfileUrl(profile.profileUrl)?.href === profileUrl;
}

async function fetchProfile(
  profileUrl: string,
  provider: ProfileProvider,
): Promise<ProfileLookupResult> {
  let rawProfile: unknown;
  try {
    rawProfile = await provider.lookup(profileUrl);
  } catch (error) {
    if (error instanceof ProfileProviderError) {
      return { ok: false, code: error.code };
    }
    return { ok: false, code: "SOURCE_UNAVAILABLE" };
  }

  const parsed = ProfileSchema.safeParse(rawProfile);
  if (!parsed.success || !matchesProfileUrl(parsed.data, profileUrl)) {
    return { ok: false, code: "INVALID_SOURCE_RESPONSE" };
  }

  const profile = parsed.data;
  const unavailableFields = nullableFields.filter(
    (field) => profile[field] === null,
  );
  const missingRequiredField = unavailableFields.some(
    (field) => field !== "photoUrl",
  );

  return {
    ok: true,
    response: {
      data: profile,
      metadata: {
        source: provider.source,
        fetchedAt: new Date().toISOString(),
        cached: false,
        completeness: missingRequiredField ? "partial" : "complete",
        unavailableFields,
      },
    },
  };
}
