import express from "express";
import { createProfileLookupHandler } from "./controllers/profile-lookup.ts";
import type { ProfileProvider } from "./providers/profile-provider.ts";

export function createApp(provider?: ProfileProvider) {
  const app = express();

  app.use(express.json({ limit: "8kb" }));
  app.post("/api/profiles/lookup", createProfileLookupHandler(provider));

  return app;
}
