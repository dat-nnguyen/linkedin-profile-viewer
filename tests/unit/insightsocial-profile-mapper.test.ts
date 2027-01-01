import { describe, expect, it } from "vitest";
import { mapInsightSocialProfile } from "../../src/providers/insightsocial-profile-mapper.ts";

const author = {
  url: "https://www.linkedin.com/in/example/?trk=demo",
  display_name: "  Example Person  ",
};
const payload = { success: true, data: { author } };

describe("mapInsightSocialProfile", () => {
  it("maps the returned identity when headline and photo are absent", () => {
    expect(mapInsightSocialProfile(payload)).toEqual({
      profileUrl: author.url,
      fullName: "Example Person",
      headline: null,
      photoUrl: null,
      experience: null,
      education: null,
      skills: null,
    });
  });

  it.each([
    {
      label: "trims the headline and preserves an HTTPS photo",
      headline: "  Software Engineer  ",
      avatarUrl: "https://example.test/profile.jpg",
      expected: { headline: "Software Engineer", photoUrl: "https://example.test/profile.jpg" },
    },
    {
      label: "preserves a valid headline when the photo uses HTTP",
      headline: "Software Engineer",
      avatarUrl: "http://example.test/profile.jpg",
      expected: { headline: "Software Engineer", photoUrl: null },
    },
    {
      label: "preserves a valid photo when the headline is blank",
      headline: "   ",
      avatarUrl: "https://example.test/profile.jpg",
      expected: { headline: null, photoUrl: "https://example.test/profile.jpg" },
    },
  ])("$label", ({ headline, avatarUrl, expected }) => {
    const input = { ...payload, data: { headline, author: { ...author, avatar_url: avatarUrl } } };

    expect(mapInsightSocialProfile(input)).toMatchObject({
      profileUrl: author.url,
      ...expected,
    });
  });

  it.each([
    {
      label: "maps experience entries with missing fields",
      background: {
        experiences: [{ title: "  Engineer  " }, { company: { name: "Example Corp" } }],
      },
      expected: [
        { title: "Engineer", company: null },
        { title: null, company: "Example Corp" },
      ],
    },
    {
      label: "preserves a confirmed empty experience list",
      background: { experiences: [] },
      expected: [],
    },
    {
      label: "marks a missing experience list as unavailable",
      background: {},
      expected: null,
    },
    {
      label: "marks an experience list with invalid source types as unavailable",
      background: { experiences: [{ title: 42 }] },
      expected: null,
    },
  ])("$label", ({ background, expected }) => {
    const input = { ...payload, data: { author, background } };

    expect(mapInsightSocialProfile(input)).toMatchObject({
      profileUrl: author.url,
      experience: expected,
    });
  });

  it("keeps an experience entry when optional source details are malformed", () => {
    const input = {
      ...payload,
      data: {
        author,
        background: {
          experiences: [{
            title: "Engineer",
            date: { start: 42, end: "  Present  " },
            employment_type: [],
            description: "   ",
          }],
        },
      },
    };

    const experience = mapInsightSocialProfile(input)?.experience;
    expect(experience).toEqual([{
      title: "Engineer",
      company: null,
      dateRange: { end: "Present" },
    }]);
    expect(experience?.[0]?.description).toBeUndefined();
    expect(experience?.[0]?.employmentType).toBeUndefined();
  });

  it.each([
    {
      label: "maps education entries with missing fields",
      background: {
        educations: [{ school: "  Example University  " }, { degree: "Bachelor of Science" }],
      },
      expected: [
        { school: "Example University", degree: null },
        { school: null, degree: "Bachelor of Science" },
      ],
    },
    {
      label: "preserves a confirmed empty education list",
      background: { educations: [] },
      expected: [],
    },
    {
      label: "marks a missing education list as unavailable",
      background: {},
      expected: null,
    },
    {
      label: "marks an education list with invalid source types as unavailable",
      background: { educations: [{ school: 42 }] },
      expected: null,
    },
  ])("$label", ({ background, expected }) => {
    const input = { ...payload, data: { author, background } };

    expect(mapInsightSocialProfile(input)).toMatchObject({
      profileUrl: author.url,
      education: expected,
    });
  });

  it.each([
    {
      label: "maps and trims skill names",
      background: { skills: [{ skill: "  TypeScript  " }, { skill: "React" }] },
      expected: ["TypeScript", "React"],
    },
    {
      label: "preserves a confirmed empty skills list",
      background: { skills: [] },
      expected: [],
    },
    {
      label: "marks a missing skills list as unavailable",
      background: {},
      expected: null,
    },
    {
      label: "marks a skills list with invalid source types as unavailable",
      background: { skills: [42] },
      expected: null,
    },
  ])("$label", ({ background, expected }) => {
    const input = { ...payload, data: { author, background } };

    expect(mapInsightSocialProfile(input)).toMatchObject({
      profileUrl: author.url,
      skills: expected,
    });
  });

  it.each([
    { label: "a null payload", input: null },
    { label: "an unsuccessful response", input: { ...payload, success: false } },
    { label: "a missing author", input: { ...payload, data: {} } },
    {
      label: "a missing URL",
      input: { ...payload, data: { author: { display_name: author.display_name } } },
    },
    {
      label: "a missing name",
      input: { ...payload, data: { author: { url: author.url } } },
    },
    {
      label: "a URL with the wrong type",
      input: { ...payload, data: { author: { ...author, url: 42 } } },
    },
    {
      label: "a non-LinkedIn URL",
      input: { ...payload, data: { author: { ...author, url: "https://example.test" } } },
    },
    {
      label: "a blank name",
      input: { ...payload, data: { author: { ...author, display_name: "   " } } },
    },
  ])("returns null for $label", ({ input }) => {
    expect(mapInsightSocialProfile(input)).toBeNull();
  });
});
