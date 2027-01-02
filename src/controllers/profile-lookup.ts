import type { RequestHandler } from "express";
import type { ProfileCache } from "../cache/profile-cache.ts";
import type { ProfileProvider } from "../providers/profile-provider.ts";
import {
  createProfileLookup,
  type ProfileLookupError,
} from "../services/profile-service.ts";

/** Maps every service error to the public HTTP status. */
const errorStatus: Record<ProfileLookupError, number> = {
  INVALID_URL: 400,
  PROFILE_RESTRICTED: 403,
  PROFILE_NOT_FOUND: 404,
  RATE_LIMITED: 429,
  INVALID_SOURCE_RESPONSE: 502,
  SOURCE_UNAVAILABLE: 503,
  SOURCE_TIMEOUT: 504,
};

/**
 * Adapts the profile lookup service to the Express endpoint.
 *
 * @param provider - The source to pass to the service, if configured.
 * @param cache - The optional profile cache to pass to the service.
 * @returns A handler that reads the request URL and sends the JSON response.
 */
export function createProfileLookupHandler(
  provider?: ProfileProvider,
  cache?: ProfileCache,
): RequestHandler {
  const lookupProfile = createProfileLookup(provider, cache);
  return async (req, res) => {
    const result = await lookupProfile(req.body?.url);

    if (!result.ok) {
      res
        .status(errorStatus[result.code])
        .json({ error: { code: result.code } });
      return;
    }

    res.status(200).json(result.response);
  };
}
