import * as z from "zod";
import { ProfileSchema, type Profile } from "../profile.schema.ts";

/** Provisional author fields. Verify these keys against a saved single-profile response before live use. */
const authorSchema = z.object({
  url: z.string(),
  display_name: z.string(),
  headline: z.unknown().optional(),
  photo_url: z.unknown().optional(),
});

const responseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    author: authorSchema,
  }),
});

const headlineSchema = z.string().trim().min(1);
const photoUrlSchema = z.url({ protocol: /^https$/ });

/**
 * Maps identity, headline, and photo from a successful single-profile response.
 * Preserves the source URL for the service's identity check. Missing or invalid
 * headline and photo values are represented as null independently.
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
  const headline = headlineSchema.safeParse(author.headline);
  const photo = photoUrlSchema.safeParse(author.photo_url);

  const candidate = {
    profileUrl: author.url,
    fullName: author.display_name,
    headline: headline.success ? headline.data : null,
    photoUrl: photo.success ? photo.data : null,
    experience: null,
    education: null,
    skills: null,
  };

  const profile = ProfileSchema.safeParse(candidate);
  return profile.success ? profile.data : null;
}
