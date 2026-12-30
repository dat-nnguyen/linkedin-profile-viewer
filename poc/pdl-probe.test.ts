import { strict as assert } from "node:assert";
import { test } from "node:test";
import { probePdl } from "./pdl-probe.ts";

const profileUrl = "https://www.linkedin.com/in/synthetic-test-profile";

test("uses the request header for the key and summarizes a matching record", async () => {
  const result = await probePdl(`${profileUrl}/?trk=test`, "fixture-key", async (input, init) => {
    assert.ok(input instanceof URL);
    assert.equal(input.origin, "https://api.peopledatalabs.com");
    assert.equal(input.searchParams.get("profile"), profileUrl);
    assert.equal(input.searchParams.has("api_key"), false);
    assert.equal(new Headers(init?.headers).get("X-Api-Key"), "fixture-key");
    assert.equal(init?.redirect, "error");

    return Response.json({ data: {
      linkedin_url: "linkedin.com/in/synthetic-test-profile",
      full_name: "Synthetic Person",
      job_title: "Example Role",
      experience: [{ title: { name: "Example Role" }, company: { name: "Example Company" } }],
      education: [],
      skills: null,
    } });
  });

  assert.equal(result.result, "profile-url-matched");
  assert.ok("fields" in result);
  assert.deepEqual(result.fields, {
    fullName: true,
    jobTitle: true,
    experienceEntries: 1,
    educationEntries: 0,
    skills: null,
  });
});

test("distinguishes missing credentials, an unmatched URL and a dataset miss", async () => {
  await assert.rejects(probePdl(profileUrl, undefined, async () => {
    assert.fail("A request must not run without a key");
  }), /PDL_API_KEY/);

  const wrongProfile = await probePdl(profileUrl, "fixture-key", async () =>
    Response.json({ data: { linkedin_url: "linkedin.com/in/unrelated-fixture" } }),
  );
  assert.equal(wrongProfile.result, "identity-unconfirmed");

  const noMatch = await probePdl(profileUrl, "fixture-key", async () =>
    new Response(null, { status: 404 }),
  );
  assert.equal(noMatch.result, "no-dataset-match");
});
