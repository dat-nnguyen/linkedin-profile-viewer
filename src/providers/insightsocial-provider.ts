import * as z from "zod";
import { mapInsightSocialProfile } from "./insightsocial-profile-mapper.ts";
import { ProfileProviderError, type ProfileProvider } from "./profile-provider.ts";

const profileEndpoint = "https://api.insightsocial.app/v1/linkedin/profile/all";
const quotaCacheMs = 10_000;

const errorResponseSchema = z.object({
  success: z.literal(false),
  error: z.object({ type: z.string() }),
});

const quotaQuoteSchema = z.object({
  success: z.literal(true),
  credits_remaining: z.int().nonnegative(),
  data: z.object({ dry_run: z.object({ credits_max: z.int().positive() }) }),
});

/** Uses a price quote to read the balance and cost without requesting a profile. */
async function fetchLookupQuota(apiKey: string, fetchImpl: typeof fetch): Promise<number | null> {
  const url = new URL(profileEndpoint);
  url.searchParams.set("url", "https://www.linkedin.com/in/profile-viewer-quota-example");
  url.searchParams.set("dry_run", "1");

  const response = await fetchImpl(url, {
    headers: { "x-api-key": apiKey },
    signal: AbortSignal.timeout(5_000),
    redirect: "error",
  });
  if (!response.ok) return null;

  const quote = quotaQuoteSchema.safeParse(await response.json());
  if (!quote.success) return null;

  return Math.floor(quote.data.credits_remaining / quote.data.data.dry_run.credits_max);
}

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
) {
  let quotaRead: { expiresAt: number; result: Promise<number | null> } | undefined;

  return {
    source: "insightsocial",
    getLookupQuota() {
      // Share one quote across visitors who load the lookup form together.
      const now = Date.now();
      if (!quotaRead || now >= quotaRead.expiresAt) {
        quotaRead = {
          expiresAt: now + quotaCacheMs,
          result: fetchLookupQuota(apiKey, fetchImpl).catch(() => null),
        };
      }
      return quotaRead.result;
    },
    async lookup(profileUrl) {
      const url = new URL(profileEndpoint);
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
        if (response.status === 402 || errorType === "INSUFFICIENT_CREDITS") {
          throw new ProfileProviderError("INSUFFICIENT_CREDITS");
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
      } finally {
        // A provider lookup may have spent credits. Read a new quote on the next request.
        quotaRead = undefined;
      }
    },
  } satisfies ProfileProvider;
}
