import { normalizeProfileUrl } from "./probe.ts";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export async function probePdl(profileUrl: string, apiKey: string | undefined, fetcher = fetch) {
  if (!hasText(apiKey)) throw new Error("Set PDL_API_KEY in .env or in the server environment");

  const profile = normalizeProfileUrl(profileUrl);
  const request = new URL("https://api.peopledatalabs.com/v5/person/enrich");
  request.searchParams.set("profile", profile.href);
  request.searchParams.set("min_likelihood", "6");
  request.searchParams.set("data_include", [
    "linkedin_url",
    "full_name",
    "job_title",
    "experience.title.name",
    "experience.company.name",
    "education.school.name",
    "skills",
  ].join(","));

  const start = performance.now();
  const response = await fetcher(request, {
    headers: { Accept: "application/json", "X-Api-Key": apiKey.trim() },
    redirect: "error",
    signal: AbortSignal.timeout(8_000),
  });
  const report = (result: string) => ({
    status: response.status,
    elapsedMs: Math.round(performance.now() - start),
    result,
  });

  if (!response.ok) {
    await response.body?.cancel();
    if (response.status === 401 || response.status === 403) return report("key-rejected");
    if (response.status === 402) return report("credits-exhausted");
    if (response.status === 404) return report("no-dataset-match");
    if (response.status === 429) return report("rate-limited");
    return report("upstream-error");
  }

  const payload: unknown = await response.json().catch(() => null);
  if (!isObject(payload) || !isObject(payload.data)) return report("invalid-response");

  const data = payload.data;
  if (!hasText(data.linkedin_url)) return report("identity-unconfirmed");
  const returnedUrl = data.linkedin_url.includes("://")
    ? data.linkedin_url
    : `https://${data.linkedin_url}`;
  try {
    if (normalizeProfileUrl(returnedUrl).href !== profile.href) return report("identity-unconfirmed");
  } catch {
    return report("identity-unconfirmed");
  }

  return {
    ...report("profile-url-matched"),
    fields: {
      fullName: hasText(data.full_name),
      jobTitle: hasText(data.job_title),
      experienceEntries: Array.isArray(data.experience) ? data.experience.length : null,
      educationEntries: Array.isArray(data.education) ? data.education.length : null,
      skills: Array.isArray(data.skills) ? data.skills.filter(hasText).length : null,
    },
  };
}

if (import.meta.main) {
  try {
    const profileUrl = process.argv[2];
    if (!profileUrl) throw new Error("Usage: npm --prefix poc run probe:pdl -- <LinkedIn profile URL>");
    const result = await probePdl(profileUrl, process.env.PDL_API_KEY);
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : "PDL probe failed");
    process.exitCode = 1;
  }
}
