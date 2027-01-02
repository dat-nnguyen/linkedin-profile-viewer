import { createApp } from "./app.ts";
import { createMemcachedProfileCache } from "./cache/memcached-profile-cache.ts";
import { createInsightSocialProvider } from "./providers/insightsocial-provider.ts";

const PORT = process.env.PORT || 3000;
const apiKey = process.env.INSIGHTSOCIAL_API_KEY?.trim();
const provider = apiKey ? createInsightSocialProvider(apiKey) : undefined;
const cacheEnabled = process.env.PROFILE_CACHE_ENABLED?.trim() === "true";
const memcachedServer = process.env.MEMCACHED_SERVER?.trim();
const cache = cacheEnabled && memcachedServer
  ? createMemcachedProfileCache(memcachedServer)
  : undefined;
const app = createApp(provider, cache, cacheEnabled);

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
