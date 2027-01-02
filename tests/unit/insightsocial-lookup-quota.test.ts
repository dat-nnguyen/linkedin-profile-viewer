import { describe, expect, it, vi } from "vitest";
import { createInsightSocialProvider } from "../../src/providers/insightsocial-provider.ts";

function createQuote(creditsRemaining: number) {
  return Response.json({
    success: true,
    credits_remaining: creditsRemaining,
    data: { dry_run: { credits_min: 20, credits_max: 50 } },
  });
}

describe("InsightSocial lookup quota", () => {
  it("uses the price ceiling and shares a free quote between requests", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(createQuote(120));
    const provider = createInsightSocialProvider("test-api-key", fetchImpl);

    await expect(Promise.all([provider.getLookupQuota(), provider.getLookupQuota()]))
      .resolves.toEqual([2, 2]);
    expect(fetchImpl).toHaveBeenCalledExactlyOnceWith(
      new URL("https://api.insightsocial.app/v1/linkedin/profile/all?url=https%3A%2F%2Fwww.linkedin.com%2Fin%2Fprofile-viewer-quota-example&dry_run=1"),
      { headers: { "x-api-key": "test-api-key" }, signal: expect.any(AbortSignal), redirect: "error" },
    );
  });

  it("reports zero when the balance is below the price of one lookup", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(createQuote(48));
    const provider = createInsightSocialProvider("test-api-key", fetchImpl);

    await expect(provider.getLookupQuota()).resolves.toBe(0);
  });

  it("reports an unknown balance when the quote is invalid", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(
      Response.json({ success: true, credits_remaining: 48 }),
    );
    const provider = createInsightSocialProvider("test-api-key", fetchImpl);

    await expect(provider.getLookupQuota()).resolves.toBeNull();
  });

  it("requests a new quote when the short cache expires", async () => {
    const clock = vi.spyOn(Date, "now").mockReturnValue(0);
    try {
      const fetchImpl = vi.fn<typeof fetch>()
        .mockResolvedValueOnce(createQuote(120))
        .mockResolvedValueOnce(createQuote(70));
      const provider = createInsightSocialProvider("test-api-key", fetchImpl);

      await expect(provider.getLookupQuota()).resolves.toBe(2);
      clock.mockReturnValue(9_999);
      await expect(provider.getLookupQuota()).resolves.toBe(2);
      clock.mockReturnValue(10_000);
      await expect(provider.getLookupQuota()).resolves.toBe(1);
      expect(fetchImpl).toHaveBeenCalledTimes(2);
    } finally {
      clock.mockRestore();
    }
  });
});
