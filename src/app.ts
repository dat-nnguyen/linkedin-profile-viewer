import express from "express";
import { createProfileLookupHandler } from "./controllers/profile-lookup.ts";
import type { ProfileProvider } from "./providers/profile-provider.ts";

/**
 * Configures the Express app without binding a network port.
 *
 * @param provider - The profile source to inject into the lookup route.
 * @returns The app instance for the server or integration tests.
 */
export function createApp(provider?: ProfileProvider) {
  const app = express();

  app.use(express.json({ limit: "8kb" }));
  app.post("/api/profiles/lookup", createProfileLookupHandler(provider));

  return app;
}
