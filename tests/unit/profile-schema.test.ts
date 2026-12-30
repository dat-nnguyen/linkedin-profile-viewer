import { describe, expect, it } from "vitest";
import { ProfileSchema } from "../../src/profile.schema.ts";

const profile = {
  profileUrl: "https://www.linkedin.com/in/example",
  fullName: "  Example Person  ",
  headline: null,
  photoUrl: "https://example.test/photo.jpg",
  experience: [{ title: "Engineer", company: null }],
  education: [{ school: "Example University", degree: null }],
  skills: ["TypeScript"],
};

describe("ProfileSchema", () => {
  it("parses a profile and trims the name", () => {
    expect(ProfileSchema.parse(profile)).toEqual({
      ...profile,
      fullName: "Example Person",
    });
  });

  it("preserves unavailable fields and confirmed empty lists", () => {
    const data = ProfileSchema.parse({
      ...profile,
      photoUrl: null,
      experience: null,
      education: [],
      skills: [],
    });

    expect(data.experience).toBeNull();
    expect(data.education).toEqual([]);
    expect(data.skills).toEqual([]);
  });

  it.each([
    { field: "profileUrl", value: "https://example.test/in/example" },
    { field: "photoUrl", value: "mailto:test@example.test" },
    { field: "experience", value: [42] },
    { field: "experience", value: [{ title: null, company: null }] },
    { field: "education", value: [null] },
    { field: "education", value: [{ school: null, degree: null }] },
  ])("rejects invalid $field data: $value", ({ field, value }) => {
    const result = ProfileSchema.safeParse({ ...profile, [field]: value });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path[0]).toBe(field);
  });
});
