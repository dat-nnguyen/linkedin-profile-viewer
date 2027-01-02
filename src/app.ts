import { fileURLToPath } from "node:url";
import express from "express";
import type { ProfileCache } from "./cache/profile-cache.ts";
import { createProfileLookupHandler } from "./controllers/profile-lookup.ts";
import type { ProfileProvider } from "./providers/profile-provider.ts";

const clientDist = fileURLToPath(new URL("../client/dist/", import.meta.url));

/**
 * Configures the Express app without binding a network port.
 *
 * @param provider - The profile source to inject into the lookup route.
 * @param cache - The optional profile cache to inject into the lookup route.
 * @param allowSessionRestore - Whether successful results can be kept by the browser.
 * @returns The app instance for the server or integration tests.
 */
export function createApp(
  provider?: ProfileProvider,
  cache?: ProfileCache,
  allowSessionRestore = false,
) {
  const app = express();

  app.get("/api/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });
  app.get("/api/profiles/quota", async (_req, res) => {
    const remaining = await provider?.getLookupQuota?.();
    res.set("Cache-Control", "no-store").json({ remaining: remaining ?? null });
  });
  app.use(express.json({ limit: "8kb" }));
  app.post("/api/profiles/lookup", createProfileLookupHandler(provider, cache, allowSessionRestore));
  app.use(express.static(clientDist));

  return app;
}
