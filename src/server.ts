import { createApp } from "./app.ts";
import { createInsightSocialProvider } from "./providers/insightsocial-provider.ts";

const PORT = process.env.PORT || 3000;
const apiKey = process.env.INSIGHTSOCIAL_API_KEY?.trim();
const provider = apiKey ? createInsightSocialProvider(apiKey) : undefined;
const app = createApp(provider);

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
