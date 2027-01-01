import type { ProfileLookupError, ProfileResponse } from "../../src/services/profile-service.ts";

type LookupResult =
  | { ok: true; response: ProfileResponse }
  | { ok: false; message: string; invalidUrl: boolean };

const errorMessages: Record<ProfileLookupError, string> = {
  INVALID_URL: "Enter a LinkedIn personal profile URL, such as https://www.linkedin.com/in/example.",
  PROFILE_RESTRICTED: "The source restricted access to this profile.",
  PROFILE_NOT_FOUND: "Profile not found. Check the link and try again.",
  RATE_LIMITED: "The lookup limit was reached. Wait before trying again.",
  INVALID_SOURCE_RESPONSE: "The source returned profile data we could not display.",
  SOURCE_UNAVAILABLE: "The profile source is temporarily unavailable. Try again later.",
  SOURCE_TIMEOUT: "The source took too long to respond. Try again later.",
};

/**
 * Looks up a profile through the app's same-origin API.
 *
 * @param url - The link entered by the user.
 * @returns The profile response or a message suitable for the lookup form.
 */
export async function lookupProfile(url: string): Promise<LookupResult> {
  const response = await fetch("/api/profiles/lookup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  const body: (Partial<ProfileResponse> & { error?: { code?: unknown } }) | null =
    await response.json().catch(() => null);

  if (response.ok && body?.data && body.metadata) {
    return { ok: true, response: { data: body.data, metadata: body.metadata } };
  }

  const code = body?.error?.code;
  const message = typeof code === "string" && Object.hasOwn(errorMessages, code)
    ? errorMessages[code as ProfileLookupError]
    : "The lookup could not be completed. Try again.";

  return { ok: false, message, invalidUrl: code === "INVALID_URL" };
}
