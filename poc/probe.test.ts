import { strict as assert } from "node:assert";
import { createServer } from "node:http";
import { test } from "node:test";
import { normalizeProfileUrl, probeProfile } from "./probe.ts";

test("normalizes LinkedIn profile links and rejects other destinations", () => {
  assert.equal(
    normalizeProfileUrl("https://linkedin.com/in/example/?trk=demo#about").href,
    "https://www.linkedin.com/in/example",
  );
  assert.throws(() => normalizeProfileUrl("https://www.linkedin.com.example.test/in/example/"));
  assert.throws(() => normalizeProfileUrl("https://www.linkedin.com/company/example/"));
  assert.throws(() => normalizeProfileUrl("https://www.linkedin.com/in/example%2Fother/"));
});

test("reads synthetic HTML and classifies unconfirmed and limited responses", async () => {
  let requests = 0;
  const server = createServer((request, response) => {
    requests += 1;
    response.setHeader("Content-Type", "text/html; charset=utf-8");

    switch (request.url) {
      case "/in/example/":
        response.end(`<html><head>
          <link rel="canonical" href="/in/example/">
          <meta property="og:type" content="profile">
          <meta property="og:title" content="Synthetic profile">
        </head><body></body></html>`);
        break;
      case "/redirect/":
        response.writeHead(302, { Location: "/in/example/" }).end();
        break;
      case "/restricted/":
        response.writeHead(403).end();
        break;
      case "/limited/":
        response.writeHead(429).end();
        break;
      default:
        response.end("<html><head><title>Sign in</title></head><body></body></html>");
    }
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const baseUrl = `http://127.0.0.1:${address.port}`;
    const profile = await probeProfile(new URL("/in/example/", baseUrl));
    assert.equal(profile.result, "profile-markers-found");
    assert.ok("profileMarkers" in profile);
    assert.equal(profile.profileMarkers.openGraphTitle, true);
    assert.equal(profile.profileMarkers.openGraphImage, false);

    assert.equal((await probeProfile(new URL("/sign-in/", baseUrl))).result, "profile-unconfirmed");
    assert.equal((await probeProfile(new URL("/restricted/", baseUrl))).result, "restricted");
    assert.equal((await probeProfile(new URL("/limited/", baseUrl))).result, "rate-limited");
    assert.equal((await probeProfile(new URL("/redirect/", baseUrl))).result, "redirect");
    assert.equal(requests, 5);
  } finally {
    server.close();
  }
});
