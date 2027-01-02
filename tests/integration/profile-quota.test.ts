import request from "supertest";
import { expect, it, vi } from "vitest";
import { createApp } from "../../src/app.ts";
import { createInsightSocialProvider } from "../../src/providers/insightsocial-provider.ts";

const profileUrl = "https://www.linkedin.com/in/example";

it("reports an unknown quota without a configured provider", async () => {
  await request(createApp())
    .get("/api/profiles/quota")
    .expect("Cache-Control", "no-store")
    .expect(200, { remaining: null });
});

it("refreshes the quota after a profile lookup and reports insufficient credits separately", async () => {
  let credits = 98;
  const fetchImpl = vi.fn<typeof fetch>().mockImplementation(async (input) => {
    if (new URL(String(input)).searchParams.has("dry_run")) {
      return Response.json({
        success: true,
        credits_remaining: credits,
        data: { dry_run: { credits_max: 50 } },
      });
    }
    if (credits < 50) {
      return Response.json({ success: false, error: { type: "INSUFFICIENT_CREDITS" } }, { status: 402 });
    }
    credits -= 50;
    return Response.json({
      success: true,
      data: { author: { url: profileUrl, display_name: "Example Person" } },
    });
  });
  const api = request(createApp(createInsightSocialProvider("test-api-key", fetchImpl)));

  await api.get("/api/profiles/quota").expect(200, { remaining: 1 });
  await api.post("/api/profiles/lookup").send({ url: profileUrl }).expect(200);
  await api.get("/api/profiles/quota").expect(200, { remaining: 0 });
  await api.post("/api/profiles/lookup").send({ url: profileUrl })
    .expect(503, { error: { code: "INSUFFICIENT_CREDITS" } });
  expect(fetchImpl).toHaveBeenCalledTimes(4);
});
