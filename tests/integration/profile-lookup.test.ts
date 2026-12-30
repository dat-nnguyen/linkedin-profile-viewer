import request from "supertest";
import { describe, it } from "vitest";
import { createApp } from "../../src/app.ts";

describe("POST /api/profiles/lookup", () => {
  it.each([
    { label: "a missing URL", body: {} },
    { label: "a non-string URL", body: { url: 42 } },
    {
      label: "a LinkedIn company URL",
      body: { url: "https://www.linkedin.com/company/example" },
    },
  ])("rejects $label", async ({ body }) => {
    await request(createApp())
      .post("/api/profiles/lookup")
      .send(body)
      .expect(400, { error: { code: "INVALID_URL" } });
  });

  it("reports an unavailable source for a valid profile URL", async () => {
    await request(createApp())
      .post("/api/profiles/lookup")
      .send({ url: "https://www.linkedin.com/in/example/" })
      .expect(503, { error: { code: "SOURCE_UNAVAILABLE" } });
  });
});
