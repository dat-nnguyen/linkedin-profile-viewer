import { describe, expect, it } from "vitest";
import { normalizeProfileUrl } from "../../src/validators/profile-url.ts";

describe("normalizeProfileUrl", () => {
  it.each([
    {
      label: "trim whitespace and remove tracking, fragment, and trailing slash",
      input: "  https://linkedin.com/in/example/?trk=demo#about  ",
      expected: "https://www.linkedin.com/in/example",
    },
    {
      label: "preserve an already canonical URL",
      input: "https://www.linkedin.com/in/example",
      expected: "https://www.linkedin.com/in/example",
    },
    {
      label: "accept a Unicode handle",
      input: "https://www.linkedin.com/in/nguy%E1%BB%85n/",
      expected: "https://www.linkedin.com/in/nguy%E1%BB%85n",
    },
  ])("$label", ({ input, expected }) => {
    expect(normalizeProfileUrl(input)?.href).toBe(expected);
  });

  it.each([
    ["an empty input", ""],
    ["a malformed URL", "not a URL"],
    ["a non-HTTPS URL", "http://www.linkedin.com/in/example"],
    ["a lookalike host", "https://www.linkedin.com.example.test/in/example"],
    ["an unrelated host", "https://example.test/in/example"],
    ["a company page", "https://www.linkedin.com/company/example"],
    ["a missing handle", "https://www.linkedin.com/in/"],
    ["an extra path segment", "https://www.linkedin.com/in/example/other"],
    ["an encoded slash", "https://www.linkedin.com/in/example%2Fother"],
    ["an invalid percent escape", "https://www.linkedin.com/in/example%ZZ"],
    ["embedded credentials", "https://user:pass@www.linkedin.com/in/example"],
    ["an unexpected port", "https://www.linkedin.com:8443/in/example"],
  ])("returns null for %s", (_label, input) => {
    expect(normalizeProfileUrl(input)).toBeNull();
  });
});
