import * as z from "zod";
import { ProfileSchema, type Profile } from "../profile.schema.ts";

/** Provisional author fields. Verify these keys against a saved single-profile response before live use. */
const authorSchema = z.object({
  url: z.string(),
  display_name: z.string(),
});

const responseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    author: authorSchema,
  }),
});

/**
 * Maps identity from a successful single-profile response. Preserves the URL
 * from the source so the service can check it against the requested profile.
 * Fields outside the identity mapping are set to null.
 *
 * @param payload - The untrusted InsightSocial JSON response.
 * @returns The validated app profile, or null if the source shape or profile is invalid.
 * @see {@link https://www.insightsocial.app/docs/api-reference/linkedin/profile-all}
 */
export function mapInsightSocialProfile(payload: unknown): Profile | null {
  const response = responseSchema.safeParse(payload);
  if (!response.success) {
    return null;
  }

  const author = response.data.data.author;

  const candidate = {
    profileUrl: author.url,
    fullName: author.display_name,
    headline: null,
    photoUrl: null,
    experience: null,
    education: null,
    skills: null,
  };

  const profile = ProfileSchema.safeParse(candidate);
  return profile.success ? profile.data : null;
}
