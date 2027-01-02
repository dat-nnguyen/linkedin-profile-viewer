import * as z from "zod";
import { normalizeProfileUrl } from "./validators/profile-url.ts";

const nonEmptyText = z.string().trim().min(1);
const dateRangeSchema = z.object({
  start: nonEmptyText.optional(),
  end: nonEmptyText.optional(),
});

export type DateRange = z.infer<typeof dateRangeSchema>;

const experienceSchema = z.object({
  title: nonEmptyText.nullable(),
  company: nonEmptyText.nullable(),
  dateRange: dateRangeSchema.optional(),
  employmentType: nonEmptyText.optional(),
  description: nonEmptyText.optional(),
}).refine(({ title, company }) => title !== null || company !== null, {
  message: "Experience must include a title or company",
});

const educationSchema = z.object({
  school: nonEmptyText.nullable(),
  degree: nonEmptyText.nullable(),
  dateRange: dateRangeSchema.optional(),
}).refine(({ school, degree }) => school !== null || degree !== null, {
  message: "Education must include a school or degree",
});

/** The app profile contract. Nullable fields are unavailable; [] is a known empty list. */
export const ProfileSchema = z.object({
  profileUrl: z.string().refine((url) => normalizeProfileUrl(url) !== null, {
    message: "Expected a LinkedIn profile URL",
  }),
  fullName: z.string().trim().min(1, "Full name cannot be empty"),
  headline: z.string().nullable(),
  photoUrl: z.url({ protocol: /^https$/ }).nullable(),
  experience: z.array(experienceSchema).nullable(),
  education: z.array(educationSchema).nullable(),
  skills: z.array(z.string()).nullable(),
});

export type Profile = z.infer<typeof ProfileSchema>;

/** Shared response schema for cache entries and the recently viewed profile. */
export const ProfileResponseSchema = z.object({
  data: ProfileSchema,
  metadata: z.object({
    source: z.string(),
    fetchedAt: z.iso.datetime(),
    cached: z.boolean(),
    completeness: z.enum(["complete", "partial"]),
    unavailableFields: z.array(z.string()),
    cacheExpiresAt: z.iso.datetime().optional(),
  }),
});

export type ProfileResponse = z.infer<typeof ProfileResponseSchema>;
