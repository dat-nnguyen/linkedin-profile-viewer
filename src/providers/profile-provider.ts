import type { Profile } from "../profile.schema.ts";

/** A data source that supplies profiles in the app's format. */
export interface ProfileProvider {
  /** Source identifier included in successful lookup metadata. */
  readonly source: string;

  /** Estimates how many fresh lookups fit in the shared budget, if known. */
  getLookupQuota?(): Promise<number | null>;

  /**
   * @param profileUrl - The normalized LinkedIn profile URL.
   * @returns The profile returned by the source, mapped to the app's format.
   * @throws {ProfileProviderError} If the source failure can be classified.
   */
  lookup(profileUrl: string): Promise<Profile>;
}

export type ProfileProviderErrorCode =
  | "PROFILE_RESTRICTED"
  | "PROFILE_NOT_FOUND"
  | "INSUFFICIENT_CREDITS"
  | "RATE_LIMITED"
  | "INVALID_SOURCE_RESPONSE"
  | "SOURCE_TIMEOUT";

/** Carries a classified source failure across the provider boundary. */
export class ProfileProviderError extends Error {
  readonly code: ProfileProviderErrorCode;

  constructor(code: ProfileProviderErrorCode) {
    super(code);
    this.code = code;
  }
}
