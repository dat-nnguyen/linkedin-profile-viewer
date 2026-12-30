import express from "express";
import { normalizeProfileUrl } from "./validators/profile-url.ts";

export function createApp() {
  const app = express();

  app.use(express.json({ limit: "8kb" }));
  app.post("/api/profiles/lookup", (req, res) => {
    const input: unknown = req.body?.url;
    const profileUrl =
      typeof input === "string" ? normalizeProfileUrl(input) : null;

    if (profileUrl === null) {
      res.status(400).json({ error: { code: "INVALID_URL" } });
      return;
    }

    res.status(503).json({ error: { code: "SOURCE_UNAVAILABLE" } });
  });

  return app;
}
