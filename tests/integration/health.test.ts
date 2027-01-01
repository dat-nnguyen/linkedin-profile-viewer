import request from "supertest";
import { it } from "vitest";
import { createApp } from "../../src/app.ts";

it("reports HTTP liveness without configuring a profile provider", async () => {
  await request(createApp()).get("/api/health").expect(200, { status: "ok" });
});
