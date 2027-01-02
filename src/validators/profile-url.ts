const LINKEDIN_HOSTS = new Set(["linkedin.com", "www.linkedin.com"]);

/**
 * Validates and normalizes a LinkedIn personal profile URL. Checks the decoded
 * path to reject extra segments hidden by percent-encoded separators.
 *
 * @param input - The raw profile URL string.
 * @returns The normalized URL without tracking or fragment, or null if invalid.
 */
export function normalizeProfileUrl(input: string): URL | null {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return null;
  }

  if (
    url.protocol !== "https:" ||
    !LINKEDIN_HOSTS.has(url.hostname) ||
    url.port ||
    url.username ||
    url.password
  ) {
    return null;
  }

  let pathname: string;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    return null;
  }

  if (!/^\/in\/[\p{L}\p{M}\p{N}_-]+\/?$/u.test(pathname)) {
    return null;
  }

  url.hostname = "www.linkedin.com";
  url.pathname = url.pathname.replace(/\/$/, "");
  url.search = "";
  url.hash = "";
  return url;
}
