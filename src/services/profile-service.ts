import { ProfileSchema, type Profile } from "../profile.schema.ts";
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

export interface ProfileResponse {
  data: Profile;
  metadata: {
    source: string;
    fetchedAt: string;
    cached: boolean;
    completeness: "complete" | "partial";
    unavailableFields: string[];
  };
}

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
 * Looks up and validates a profile independently of HTTP. The returned identity
 * must match the requested URL. Missing optional photos do not affect completeness.
 *
 * @param input - The untrusted profile URL from the caller.
 * @param provider - The data source, if configured.
 * @returns Validated profile data and metadata, or a classified lookup error.
 */
export async function lookupProfile(
  input: unknown,
  provider?: ProfileProvider,
): Promise<ProfileLookupResult> {
  const profileUrl =
    typeof input === "string" ? normalizeProfileUrl(input) : null;
  if (profileUrl === null) {
    return { ok: false, code: "INVALID_URL" };
  }

  if (!provider) {
    return { ok: false, code: "SOURCE_UNAVAILABLE" };
  }

  let rawProfile: unknown;
  try {
    rawProfile = await provider.lookup(profileUrl.href);
  } catch (error) {
    if (error instanceof ProfileProviderError) {
      return { ok: false, code: error.code };
    }
    return { ok: false, code: "SOURCE_UNAVAILABLE" };
  }

  const parsed = ProfileSchema.safeParse(rawProfile);
  if (!parsed.success) {
    return { ok: false, code: "INVALID_SOURCE_RESPONSE" };
  }

  const profile = parsed.data;
  const returnedUrl = normalizeProfileUrl(profile.profileUrl);
  if (returnedUrl?.href !== profileUrl.href) {
    return { ok: false, code: "INVALID_SOURCE_RESPONSE" };
  }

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
