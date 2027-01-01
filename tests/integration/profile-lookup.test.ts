import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../../src/app.ts";
import type { Profile } from "../../src/profile.schema.ts";
import { createInsightSocialProvider } from "../../src/providers/insightsocial-provider.ts";
import { ProfileProviderError } from "../../src/providers/profile-provider.ts";

const exampleProfile = {
  profileUrl: "https://www.linkedin.com/in/example",
  fullName: "  Example Person  ",
  headline: "Engineer",
  photoUrl: "https://example.test/profile.jpg",
  experience: [],
  education: [],
  skills: ["TypeScript"],
} satisfies Profile;

const source = "test-stub";

describe("POST /api/profiles/lookup", () => {
  it.each([
    { label: "a missing URL", body: {} },
    { label: "a non-string URL", body: { url: 42 } },
    {
      label: "a LinkedIn company URL",
      body: { url: "https://www.linkedin.com/company/example" },
    },
  ])("rejects $label", async ({ body }) => {
    const lookup = vi.fn().mockResolvedValue(exampleProfile);

    await request(createApp({ source, lookup }))
      .post("/api/profiles/lookup")
      .send(body)
      .expect(400, { error: { code: "INVALID_URL" } });

    expect(lookup).not.toHaveBeenCalled();
  });

  it("reports an unavailable source for a valid profile URL", async () => {
    await request(createApp())
      .post("/api/profiles/lookup")
      .send({ url: "https://www.linkedin.com/in/example/" })
      .expect(503, { error: { code: "SOURCE_UNAVAILABLE" } });
  });

  it("looks up the canonical URL and returns the parsed profile", async () => {
    const lookup = vi.fn().mockResolvedValue(exampleProfile);

    const response = await request(createApp({ source, lookup }))
      .post("/api/profiles/lookup")
      .send({ url: "https://linkedin.com/in/example/?trk=demo#about" })
      .expect(200);

    expect(lookup).toHaveBeenCalledExactlyOnceWith(exampleProfile.profileUrl);
    expect(response.body.data).toEqual({
      ...exampleProfile,
      fullName: "Example Person",
    });
    expect(response.body.metadata.source).toBe(source);
  });

  it("returns an InsightSocial profile through the complete lookup route", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        success: true,
        data: {
          author: {
            url: exampleProfile.profileUrl,
            display_name: "  Example Person  ",
            avatar_url: "https://example.test/profile.jpg",
          },
          headline: "  Engineer  ",
          background: {
            experiences: [{
              title: "Engineer",
              company: { name: "Example Corp" },
              date: { start: "Jan 2022", end: "Present" },
              employment_type: "Full-time",
              description: "Built an internal scheduling tool.",
            }],
            educations: [{
              school: "Example University",
              date: { start: "Sep 2018", end: "Jun 2022" },
            }],
            skills: [{ skill: "  TypeScript  " }, { skill: "React" }],
          },
        },
      }),
    );
    const provider = createInsightSocialProvider("test-api-key", fetchImpl);

    const response = await request(createApp(provider))
      .post("/api/profiles/lookup")
      .send({ url: "https://linkedin.com/in/example/?trk=demo#about" })
      .expect(200);

    const expectedUrl = new URL("https://api.insightsocial.app/v1/linkedin/profile/all");
    expectedUrl.searchParams.set("url", exampleProfile.profileUrl);
    expect(fetchImpl).toHaveBeenCalledExactlyOnceWith(expectedUrl, expect.anything());
    expect(response.body.data).toEqual({
      profileUrl: exampleProfile.profileUrl,
      fullName: "Example Person",
      headline: "Engineer",
      photoUrl: "https://example.test/profile.jpg",
      experience: [{
        title: "Engineer",
        company: "Example Corp",
        dateRange: { start: "Jan 2022", end: "Present" },
        employmentType: "Full-time",
        description: "Built an internal scheduling tool.",
      }],
      education: [{
        school: "Example University",
        degree: null,
        dateRange: { start: "Sep 2018", end: "Jun 2022" },
      }],
      skills: ["TypeScript", "React"],
    });
    expect(response.body.metadata).toMatchObject({
      source: "insightsocial",
      cached: false,
      completeness: "complete",
      unavailableFields: [],
    });
  });

  it("rejects provider data that fails the profile schema", async () => {
    const lookup = vi.fn().mockResolvedValue({
      ...exampleProfile,
      fullName: "   ",
    });

    await request(createApp({ source, lookup }))
      .post("/api/profiles/lookup")
      .send({ url: exampleProfile.profileUrl })
      .expect(502, { error: { code: "INVALID_SOURCE_RESPONSE" } });
  });

  it("rejects a valid response for a different profile", async () => {
    const lookup = vi.fn().mockResolvedValue({
      ...exampleProfile,
      profileUrl: "https://www.linkedin.com/in/different",
    });

    await request(createApp({ source, lookup }))
      .post("/api/profiles/lookup")
      .send({ url: exampleProfile.profileUrl })
      .expect(502, { error: { code: "INVALID_SOURCE_RESPONSE" } });
  });

  it("accepts an equivalent URL for the requested profile", async () => {
    const lookup = vi.fn().mockResolvedValue({
      ...exampleProfile,
      profileUrl: "https://linkedin.com/in/example/?trk=demo#about",
    });

    await request(createApp({ source, lookup }))
      .post("/api/profiles/lookup")
      .send({ url: exampleProfile.profileUrl })
      .expect(200);
  });

  it.each([
    { code: "PROFILE_RESTRICTED", status: 403 },
    { code: "PROFILE_NOT_FOUND", status: 404 },
    { code: "RATE_LIMITED", status: 429 },
    { code: "SOURCE_TIMEOUT", status: 504 },
  ] as const)(
    "returns $status for a provider error with code $code",
    async ({ code, status }) => {
      const lookup = vi.fn().mockRejectedValue(new ProfileProviderError(code));

      await request(createApp({ source, lookup }))
        .post("/api/profiles/lookup")
        .send({ url: exampleProfile.profileUrl })
        .expect(status, { error: { code } });
    },
  );

  it("returns a JSON error when the provider is temporarily unavailable", async () => {
    const lookup = vi
      .fn()
      .mockRejectedValue(new Error("Temporary provider failure"));

    await request(createApp({ source, lookup }))
      .post("/api/profiles/lookup")
      .send({ url: exampleProfile.profileUrl })
      .expect(503, { error: { code: "SOURCE_UNAVAILABLE" } })
      .expect("Content-Type", /json/);
  });

  it("includes metadata for a complete, uncached profile", async () => {
    const lookup = vi.fn().mockResolvedValue(exampleProfile);

    const response = await request(createApp({ source, lookup }))
      .post("/api/profiles/lookup")
      .send({ url: exampleProfile.profileUrl })
      .expect(200);

    expect(response.body.metadata).toEqual({
      source,
      fetchedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      cached: false,
      completeness: "complete",
      unavailableFields: [],
    });
    expect(Number.isFinite(Date.parse(response.body.metadata.fetchedAt))).toBe(true);
  });

  it("lists null fields as unavailable and preserves confirmed empty lists", async () => {
    const lookup = vi.fn().mockResolvedValue({
      ...exampleProfile,
      headline: null,
      experience: null,
      education: [],
      skills: [],
    });

    const response = await request(createApp({ source, lookup }))
      .post("/api/profiles/lookup")
      .send({ url: exampleProfile.profileUrl })
      .expect(200);

    expect(response.body.data).toMatchObject({
      headline: null,
      experience: null,
      education: [],
      skills: [],
    });
    expect(response.body.metadata).toMatchObject({
      completeness: "partial",
      unavailableFields: expect.arrayContaining(["headline", "experience"]),
    });
    expect(response.body.metadata.unavailableFields).toHaveLength(2);
  });

  it("keeps a profile complete when only the optional photo is unavailable", async () => {
    const lookup = vi.fn().mockResolvedValue({ ...exampleProfile, photoUrl: null });

    const response = await request(createApp({ source, lookup }))
      .post("/api/profiles/lookup")
      .send({ url: exampleProfile.profileUrl })
      .expect(200);

    expect(response.body.data.photoUrl).toBeNull();
    expect(response.body.metadata).toMatchObject({
      completeness: "complete",
      unavailableFields: ["photoUrl"],
    });
  });
});
