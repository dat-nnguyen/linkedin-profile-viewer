import * as z from "zod";
import { mapInsightSocialProfile } from "./insightsocial-profile-mapper.ts";
import { ProfileProviderError, type ProfileProvider } from "./profile-provider.ts";

const errorResponseSchema = z.object({
  success: z.literal(false),
  error: z.object({ type: z.string() }),
});

/**
 * Reads the upstream response as untrusted JSON.
 *
 * @param response - The response returned by InsightSocial.
 * @returns The decoded JSON, or null for a non-JSON HTTP error response.
 * @throws {ProfileProviderError} If a successful response contains invalid JSON.
 */
async function readResponseJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
    if (response.ok) {
      throw new ProfileProviderError("INVALID_SOURCE_RESPONSE");
    }
    return null;
  }
}

/**
 * Creates a provider for single-profile lookups through InsightSocial.
 *
 * @param apiKey - The server-side InsightSocial credential.
 * @param fetchImpl - The HTTP client, injectable for tests.
 * @returns The profile provider used by the lookup service.
 */
export function createInsightSocialProvider(
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): ProfileProvider {
  return {
    source: "insightsocial",
    async lookup(profileUrl) {
      const url = new URL(
        "https://api.insightsocial.app/v1/linkedin/profile/all",
      );
      url.searchParams.set("url", profileUrl);

      const signal = AbortSignal.timeout(15_000);
      try {
        const response = await fetchImpl(url, {
          headers: { "x-api-key": apiKey },
          signal,
          redirect: "error",
        });
        const payload = await readResponseJson(response);
        const failure = errorResponseSchema.safeParse(payload);
        const errorType = failure.success ? failure.data.error.type : undefined;

        if (
          response.status === 429 ||
          errorType === "RATE_LIMITED" ||
          errorType === "CONCURRENCY_LIMIT"
        ) {
          throw new ProfileProviderError("RATE_LIMITED");
        }
        if (response.status === 504) {
          throw new ProfileProviderError("SOURCE_TIMEOUT");
        }
        if (errorType === "RESOURCE_NOT_FOUND") {
          throw new ProfileProviderError("PROFILE_NOT_FOUND");
        }
        if (!response.ok || failure.success) {
          throw new Error("InsightSocial lookup failed");
        }

        const profile = mapInsightSocialProfile(payload);
        if (profile === null) {
          throw new ProfileProviderError("INVALID_SOURCE_RESPONSE");
        }
        return profile;
      } catch (error) {
        if (
          signal.aborted ||
          (error instanceof Error && error.name === "TimeoutError")
        ) {
          throw new ProfileProviderError("SOURCE_TIMEOUT");
        }
        throw error;
      }
    },
  };
}
