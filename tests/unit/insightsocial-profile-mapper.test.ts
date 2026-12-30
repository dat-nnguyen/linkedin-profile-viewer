import { describe, expect, it } from "vitest";
import { mapInsightSocialProfile } from "../../src/providers/insightsocial-profile-mapper.ts";

const author = {
  url: "https://www.linkedin.com/in/example/?trk=demo",
  display_name: "  Example Person  ",
};
const payload = { success: true, data: { author } };

describe("mapInsightSocialProfile", () => {
  it("maps the returned identity and leaves unmapped fields unavailable", () => {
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
