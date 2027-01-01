import { fileURLToPath } from "node:url";
import express from "express";
import { createProfileLookupHandler } from "./controllers/profile-lookup.ts";
import type { ProfileProvider } from "./providers/profile-provider.ts";

const clientDist = fileURLToPath(new URL("../client/dist/", import.meta.url));

/**
 * Configures the Express app without binding a network port.
 *
 * @param provider - The profile source to inject into the lookup route.
 * @returns The app instance for the server or integration tests.
 */
export function createApp(provider?: ProfileProvider) {
  const app = express();

  app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });
  app.use(express.json({ limit: "8kb" }));
  app.post("/api/profiles/lookup", createProfileLookupHandler(provider));
  app.use(express.static(clientDist));

  return app;
}
