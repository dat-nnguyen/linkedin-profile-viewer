import type { Profile } from "../profile.schema.ts";

export interface ProfileProvider {
  readonly source: string;
  lookup(profileUrl: string): Promise<Profile>;
}

export type ProfileProviderErrorCode = "PROFILE_NOT_FOUND";

export class ProfileProviderError extends Error {
  readonly code: ProfileProviderErrorCode;

  constructor(code: ProfileProviderErrorCode) {
    super(code);
    this.code = code;
  }
}
