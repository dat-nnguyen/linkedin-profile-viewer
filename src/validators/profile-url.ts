const LINKEDIN_HOSTS = new Set(["linkedin.com", "www.linkedin.com"]);

export function normalizeProfileUrl(input: string): URL | null {
  const url = URL.parse(input.trim());
  if (
    !url ||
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
