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
    background: z
      .object({
        experiences: z.unknown().optional(),
        educations: z.unknown().optional(),
        skills: z.unknown().optional(),
      })
      .nullish(),
  }),
});

/** Provisional experience item fields to verify against a saved source response. */
const experienceListSchema = z.array(
  z.object({
    title: z.string().nullish(),
    company: z.string().nullish(),
  }),
);

/** Provisional education item fields to verify against a saved source response. */
const educationListSchema = z.array(
  z.object({
    school: z.string().nullish(),
    degree: z.string().nullish(),
  }),
);

const headlineSchema = z.string().trim().min(1);
const photoUrlSchema = z.url({ protocol: /^https$/ });

/** Provisional skill item shape to verify against a saved source response. */
const skillsListSchema = z.array(z.string().trim().min(1));

/**
 * Maps identity, headline, photo, experience, education, and skills. Preserves the
 * source URL for the service's identity check and the distinction between
 * missing and empty lists.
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

  const { author, background } = response.data.data;
  const headline = headlineSchema.safeParse(author.headline);
  const photo = photoUrlSchema.safeParse(author.photo_url);
  const experienceResult = experienceListSchema.safeParse(
    background?.experiences,
  );
  const experience = experienceResult.success
    ? experienceResult.data.map((item) => ({
        title: item.title ?? null,
        company: item.company ?? null,
      }))
    : null;
  const educationResult = educationListSchema.safeParse(
    background?.educations,
  );
  const education = educationResult.success
    ? educationResult.data.map((item) => ({
        school: item.school ?? null,
        degree: item.degree ?? null,
      }))
    : null;
  const skills = skillsListSchema.safeParse(background?.skills);

  const candidate = {
    profileUrl: author.url,
    fullName: author.display_name,
    headline: headline.success ? headline.data : null,
    photoUrl: photo.success ? photo.data : null,
    experience,
    education,
    skills: skills.success ? skills.data : null,
  };

  const profile = ProfileSchema.safeParse(candidate);
  return profile.success ? profile.data : null;
}
