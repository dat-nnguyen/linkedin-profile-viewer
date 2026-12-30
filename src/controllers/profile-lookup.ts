import type { RequestHandler } from "express";
import type { ProfileProvider } from "../providers/profile-provider.ts";
import { lookupProfile, type ProfileLookupError } from "../services/profile-service.ts";

const errorStatus: Record<ProfileLookupError, number> = {
  INVALID_URL: 400,
  PROFILE_NOT_FOUND: 404,
  INVALID_SOURCE_RESPONSE: 502,
  SOURCE_UNAVAILABLE: 503,
};

export function createProfileLookupHandler(provider?: ProfileProvider): RequestHandler {
  return async (req, res) => {
    const result = await lookupProfile(req.body?.url, provider);

    if (!result.ok) {
      res.status(errorStatus[result.code]).json({ error: { code: result.code } });
      return;
    }

    res.status(200).json(result.response);
  };
}
