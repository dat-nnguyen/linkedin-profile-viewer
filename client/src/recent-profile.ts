import { ProfileResponseSchema, type ProfileResponse } from "../../src/profile.schema.ts";

const storageKey = "linkedin-profile-viewer:recent:v1";
type SessionStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function isRestorable(response: ProfileResponse, now: number) {
  const expiresAt = response.metadata.cacheExpiresAt;
  return expiresAt !== undefined && Date.parse(expiresAt) > now;
}

function parseStoredProfile(raw: string): ProfileResponse | null {
  try {
    const parsed = ProfileResponseSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/**
 * Restores the latest permitted profile and removes expired or invalid data.
 *
 * @param storage - An optional session storage override for tests.
 * @param now - The current time in milliseconds.
 * @returns The profile to restore, or null when unavailable.
 */
export function restoreRecentProfile(storage?: SessionStore, now = Date.now()): ProfileResponse | null {
  try {
    const session = storage ?? window.sessionStorage;
    const raw = session.getItem(storageKey);
    if (raw === null) return null;

    const response = parseStoredProfile(raw);
    if (response && isRestorable(response, now)) return response;

    session.removeItem(storageKey);
  } catch {
    return null;
  }
  return null;
}

/**
 * Keeps a single successful lookup until its original expiry.
 *
 * @param response - The backend response, including its optional storage expiry.
 * @param storage - An optional session storage override for tests.
 * @param now - The current time in milliseconds.
 */
export function rememberRecentProfile(
  response: ProfileResponse,
  storage?: SessionStore,
  now = Date.now(),
) {
  try {
    const session = storage ?? window.sessionStorage;
    session.removeItem(storageKey);
    if (isRestorable(response, now)) {
      session.setItem(storageKey, JSON.stringify(response));
    }
  } catch {
    // The current lookup remains usable if browser storage is blocked or full.
  }
}
