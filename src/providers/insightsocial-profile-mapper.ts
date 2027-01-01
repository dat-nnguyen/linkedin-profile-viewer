import * as z from "zod";
import { ProfileSchema, type Profile } from "../profile.schema.ts";

/** Identity and avatar fields from the single-profile response. */
const authorSchema = z.object({
  url: z.string(),
  display_name: z.string(),
  avatar_url: z.unknown().optional(),
});

const responseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    author: authorSchema,
    headline: z.unknown().optional(),
    background: z
      .object({
        experiences: z.unknown().optional(),
        educations: z.unknown().optional(),
        skills: z.unknown().optional(),
      })
      .nullish(),
  }),
});

/** Optional source details are omitted when unavailable or malformed. */
const optionalDetail = z.string().trim().min(1).optional().catch(undefined);
const optionalDateRange = z
  .object({ start: optionalDetail, end: optionalDetail })
  .refine(({ start, end }) => start !== undefined || end !== undefined)
  .optional()
  .catch(undefined);

const experienceListSchema = z.array(
  z.object({
    title: z.string().nullish(),
    company: z.object({ name: z.string().nullish() }).nullish(),
    date: optionalDateRange,
    employment_type: optionalDetail,
    description: optionalDetail,
  }),
);

const educationListSchema = z.array(
  z.object({
    school: z.string().nullish(),
    degree: z.string().nullish(),
    date: optionalDateRange,
  }),
);

const headlineSchema = z.string().trim().min(1);
const photoUrlSchema = z.url({ protocol: /^https$/ });

const skillsListSchema = z.array(z.object({ skill: z.string().trim().min(1) }));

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

  const { author, background, headline: sourceHeadline } = response.data.data;
  const headline = headlineSchema.safeParse(sourceHeadline);
  const photo = photoUrlSchema.safeParse(author.avatar_url);
  const experienceResult = experienceListSchema.safeParse(
    background?.experiences,
  );
  const experience = experienceResult.success
    ? experienceResult.data.map((item) => ({
        title: item.title ?? null,
        company: item.company?.name ?? null,
        dateRange: item.date,
        employmentType: item.employment_type,
        description: item.description,
      }))
    : null;
  const educationResult = educationListSchema.safeParse(background?.educations);
  const education = educationResult.success
    ? educationResult.data.map((item) => ({
        school: item.school ?? null,
        degree: item.degree ?? null,
        dateRange: item.date,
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
    skills: skills.success ? skills.data.map((entry) => entry.skill) : null,
  };

  const profile = ProfileSchema.safeParse(candidate);
  return profile.success ? profile.data : null;
}
