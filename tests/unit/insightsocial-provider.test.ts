import { describe, expect, it, vi } from "vitest";
import { createInsightSocialProvider } from "../../src/providers/insightsocial-provider.ts";

const profileUrl = "https://www.linkedin.com/in/example";
const apiKey = "test-api-key";

describe("createInsightSocialProvider", () => {
  it("requests the profile from InsightSocial and returns the mapped data", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({
        success: true,
        data: {
          author: { url: profileUrl, display_name: "  Example Person  " },
          background: { skills: [{ skill: "TypeScript" }] },
        },
      }),
    );
    const provider = createInsightSocialProvider(apiKey, fetchImpl);

    await expect(provider.lookup(profileUrl)).resolves.toMatchObject({
      profileUrl,
      fullName: "Example Person",
      skills: ["TypeScript"],
    });
    expect(provider.source).toBe("insightsocial");
    const expectedUrl = new URL(
      "https://api.insightsocial.app/v1/linkedin/profile/all?url=https%3A%2F%2Fwww.linkedin.com%2Fin%2Fexample",
    );
    expect(fetchImpl).toHaveBeenCalledExactlyOnceWith(expectedUrl, {
      headers: { "x-api-key": apiKey },
      signal: expect.any(AbortSignal),
      redirect: "error",
    });
  });

  it.each([
    { label: "invalid JSON", body: "<html>Unexpected response</html>" },
    { label: "invalid profile data", body: JSON.stringify({ success: true, data: {} }) },
  ])("rejects a successful response containing $label", async ({ body }) => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response(body));
    const provider = createInsightSocialProvider(apiKey, fetchImpl);

    await expect(provider.lookup(profileUrl)).rejects.toMatchObject({
      code: "INVALID_SOURCE_RESPONSE",
    });
  });

  it.each([
    { status: 404, type: "RESOURCE_NOT_FOUND", code: "PROFILE_NOT_FOUND" },
    { status: 402, type: "INSUFFICIENT_CREDITS", code: "INSUFFICIENT_CREDITS" },
    { status: 429, type: "RATE_LIMITED", code: "RATE_LIMITED" },
    { status: 429, type: "CONCURRENCY_LIMIT", code: "RATE_LIMITED" },
  ])("classifies $type as $code", async ({ status, type, code }) => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({ success: false, error: { type } }, { status }),
    );
    const provider = createInsightSocialProvider(apiKey, fetchImpl);

    await expect(provider.lookup(profileUrl)).rejects.toMatchObject({ code });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("treats an endpoint 404 as a source failure", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({ success: false, error: { type: "UNKNOWN_ENDPOINT" } }, { status: 404 }),
    );
    const provider = createInsightSocialProvider(apiKey, fetchImpl);

    await expect(provider.lookup(profileUrl)).rejects.toThrow("InsightSocial lookup failed");
  });

  it.each([
    { status: 429, code: "RATE_LIMITED" },
    { status: 504, code: "SOURCE_TIMEOUT" },
  ])("classifies HTTP $status with a non-JSON body", async ({ status, code }) => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      new Response("<html>Gateway error</html>", { status }),
    );
    const provider = createInsightSocialProvider(apiKey, fetchImpl);

    await expect(provider.lookup(profileUrl)).rejects.toMatchObject({ code });
  });

  it("classifies a timeout while waiting for response headers", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockRejectedValue(
      new DOMException("Request timed out", "TimeoutError"),
    );
    const provider = createInsightSocialProvider(apiKey, fetchImpl);

    await expect(provider.lookup(profileUrl)).rejects.toMatchObject({ code: "SOURCE_TIMEOUT" });
  });

  it("classifies a timeout while reading the response body", async () => {
    const response = new Response();
    vi.spyOn(response, "json").mockRejectedValueOnce(
      new DOMException("Request timed out", "TimeoutError"),
    );
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(response);
    const provider = createInsightSocialProvider(apiKey, fetchImpl);

    await expect(provider.lookup(profileUrl)).rejects.toMatchObject({ code: "SOURCE_TIMEOUT" });
  });
});
