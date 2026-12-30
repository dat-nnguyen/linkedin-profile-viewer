import * as z from "zod";
import { normalizeProfileUrl } from "./validators/profile-url.ts";

const nonEmptyText = z.string().trim().min(1);

const experienceSchema = z.object({
  title: nonEmptyText.nullable(),
  company: nonEmptyText.nullable(),
}).refine(({ title, company }) => title !== null || company !== null, {
  message: "Experience must include a title or company",
});

const educationSchema = z.object({
  school: nonEmptyText.nullable(),
  degree: nonEmptyText.nullable(),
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
