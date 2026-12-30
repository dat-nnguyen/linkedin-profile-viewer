import type { Profile } from "../profile.schema.ts";

export interface ProfileProvider {
  readonly source: string;
  lookup(profileUrl: string): Promise<Profile>;
}
