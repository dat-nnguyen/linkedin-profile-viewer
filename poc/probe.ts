import { load } from "cheerio";

const MAX_HTML_BYTES = 2_000_000;
const TIMEOUT_MS = 8_000;
const LINKEDIN_HOSTS = new Set(["linkedin.com", "www.linkedin.com"]);

export function normalizeProfileUrl(input: string): URL {
  const url = URL.parse(input.trim());
  if (
    !url ||
    url.protocol !== "https:" ||
    !LINKEDIN_HOSTS.has(url.hostname) ||
    url.port ||
    url.username ||
    url.password ||
    !/^\/in\/[\p{L}\p{M}\p{N}_-]+\/?$/u.test(decodeURIComponent(url.pathname))
  ) {
    throw new Error(
      "Expected a LinkedIn person URL such as https://www.linkedin.com/in/example/",
    );
  }

  url.hostname = "www.linkedin.com";
  url.pathname = url.pathname.replace(/\/$/, "");
  url.search = "";
  url.hash = "";
  return url;
}

async function readHtml(body: ReadableStream<Uint8Array>): Promise<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let html = "";

  try {
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) return html + decoder.decode();

      bytes += chunk.value.byteLength;
      if (bytes > MAX_HTML_BYTES) {
        await reader.cancel();
        throw new Error("Response exceeds the PoC limit of 2 MB");
      }
      html += decoder.decode(chunk.value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
}

export async function probeProfile(url: URL) {
  const start = performance.now();
  const response = await fetch(url, {
    redirect: "manual",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const status = response.status;
  console.log("Redirect location:", response.headers.get("location"));
  const contentType = response.headers.get("content-type");
  const report = (result: string) => ({
    status,
    contentType,
    elapsedMs: Math.round(performance.now() - start),
    result,
  });

  const mediaType = contentType?.split(";")[0].trim().toLowerCase();
  if (!response.ok || mediaType !== "text/html" || !response.body) {
    await response.body?.cancel();

    if (status >= 300 && status < 400) return report("redirect");
    if (status === 401 || status === 403) return report("restricted");
    if (status === 429) return report("rate-limited");
    if (status === 404) return report("upstream-404");
    return report(response.ok ? "unexpected-content" : "upstream-error");
  }

  const $ = load(await readHtml(response.body));
  const hasContent = (property: string) =>
    Boolean($(`head meta[property="${property}"]`).attr("content")?.trim());
  const canonicalHref = $("head link[rel=canonical]").attr("href");
  const canonical = canonicalHref ? URL.parse(canonicalHref, url) : null;
  const sameOrigin =
    canonical?.origin === url.origin ||
    (url.origin === "https://www.linkedin.com" &&
      canonical?.origin === "https://linkedin.com");
  const profileMarkers = {
    canonicalMatches:
      sameOrigin &&
      canonical?.pathname.replace(/\/$/, "") ===
        url.pathname.replace(/\/$/, ""),
    profileType:
      $("head meta[property='og:type']").attr("content") === "profile",
    openGraphTitle: hasContent("og:title"),
    openGraphDescription: hasContent("og:description"),
    openGraphImage: hasContent("og:image"),
  };

  // Markup signals help investigate the response. They do not establish field coverage.
  const result =
    profileMarkers.canonicalMatches && profileMarkers.profileType
      ? "profile-markers-found"
      : "profile-unconfirmed";
  return { ...report(result), profileMarkers };
}

if (import.meta.main) {
  try {
    const input = process.argv[2];
    if (!input)
      throw new Error(
        "Usage: npm --prefix poc run probe -- <LinkedIn profile URL>",
      );
    const result = await probeProfile(normalizeProfileUrl(input));
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Probe failed");
    process.exitCode = 1;
  }
}
