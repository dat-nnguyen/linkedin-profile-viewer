# LinkedIn Profile Viewer

## Run locally

Use Node.js 24 and install from the repository root with `npm ci`. Set `INSIGHTSOCIAL_API_KEY` in a local `.env` for lookups through the configured provider.

```sh
npm run dev:server
```

In a second terminal, start the React client:

```sh
npm run dev:client
```

Open the Vite URL printed in the terminal. In development, Vite proxies `/api` to Express on port 3000. `npm run build` writes the client build to `client/dist`.

### Production build

Build the client and run Express from the repository root:

```sh
npm run build
npm start
```

Open `http://localhost:3000`, or the port set by `PORT`. Express serves the React build at `/` and the lookup API at `/api/profiles/lookup`. The liveness route at `/api/health` reports whether Express can serve requests.

For a Render Web Service, build from the repository root with `npm ci --include=dev && npm run build`, start with `npm start`, and set the health check path to `/api/health`. Use Node.js 24 and set `INSIGHTSOCIAL_API_KEY` through the service environment when public data display is approved and the demo has sufficient quota. The service uses the port provided by the host.

### Optional profile caching

Once the source permits temporary retention, set `PROFILE_CACHE_ENABLED=true`. The browser can then restore the latest successful lookup after a reload in the same tab, up to one hour from the original lookup. It reuses the saved response locally.

To reuse server-side lookups across requests, also set `MEMCACHED_SERVER` to a private Memcached address. For local development with Docker, use `MEMCACHED_SERVER=127.0.0.1:11211` after starting:

```sh
docker run --rm -p 127.0.0.1:11211:11211 memcached:1.6
```

On Render, set `MEMCACHED_SERVER` only when the service can reach a private Memcached instance. The Node web service setup above does not provision one. Leaving `MEMCACHED_SERVER` unset enables tab restoration independently when `PROFILE_CACHE_ENABLED=true`.

To run both layers in one Render Web Service, select the Docker runtime and the root `Dockerfile`, keep `/api/health` as the health check path, and set `PROFILE_CACHE_ENABLED=true` after confirming retention permission. The image starts Memcached with a 32 MB limit on `127.0.0.1:11211`; Express serves the public port. The API key is provided through Render's service environment.

## Data source investigation

The initial PoC used Node.js Fetch and Cheerio to see whether a direct request could retrieve usable profile HTML. Redirects were handled manually. The live check on December 28, 2026 used one profile URL, identified here as Sample A.

| Request | Observed result |
| --- | --- |
| Sample A with a trailing slash | `301` to the same profile path without the trailing slash. |
| Sample A after URL normalization | `999` with `Content-Type: text/html` and no `Location` header. The PoC reported `upstream-error` and skipped parsing. |

**Decision for the current scope:** Direct Fetch and Cheerio did not establish a viable live source. Profile identity and field coverage are unverified. The local tests use synthetic HTML and verify URL validation and response classification. The direct retrieval option also has restrictions under the [LinkedIn User Agreement](https://www.linkedin.com/legal/user-agreement#donts).

### Alternatives under consideration

- [Social Fetch's public viewer](https://www.socialfetch.dev/tools/linkedin-profile-viewer) is the functional benchmark for live lookups by public profile URL without viewer login. Its [documented profile API](https://www.socialfetch.dev/docs/platforms/linkedin) returns headline, employment, education, and skills in one call, at five credits per lookup. The [signup allowance](https://www.socialfetch.dev/facts) includes up to five LinkedIn profile lookups in total. Visitors to our app would share that allowance through the backend's API key. Once it is exhausted, new lookups return [`402 insufficient_credits`](https://www.socialfetch.dev/docs/errors). The provider's [API rate and concurrency limits](https://www.socialfetch.dev/docs/rate-limits) and the per-visitor quota on its own public viewer are separate. The signup allowance is useful for a PoC but does not meet the recurring zero-cost deployment requirement.
- The official [LinkedIn Profile API](https://learn.microsoft.com/en-us/linkedin/shared/integrations/people/profile-api) requires a restricted Person ID to retrieve another member's profile. An arbitrary profile URL does not supply that ID.
- [People Data Labs Person Enrichment](https://docs.peopledatalabs.com/docs/person-endpoints) accepts a profile URL and advertises up to 100 credits per month on its [Free testing plan](https://www.peopledatalabs.com/pricing/person). The [field bundles](https://docs.peopledatalabs.com/docs/person-data-field-bundles#premium-resume-fields) list `headline` as premium and `job_title` as a separate field. This is a candidate for testing job title and resume coverage. Full headline coverage and public display rights for the Free plan remain open.
- [EnrichGrid on Apify](https://apify.com/enrichgrid/linkedin-profile-scraper) documents name, headline, photo, experience, education, and skills for URL lookups. Its Free-plan rate is $1.50 per 1,000 profiles found, with a run start fee and a stated limit of 25 profiles per day. Misses carry no per-result fee. The [Apify Free plan](https://apify.com/pricing) provides $5 of shared usage credits renewed monthly. Metered usage consumes those credits. Once exhausted, the [Free plan limits further usage](https://help.apify.com/en/articles/11079614-reaching-platform-limits). Eligibility, cost, and latency for the single-profile endpoint remain unverified, along with public demo display permission and actual field coverage.
- [InsightSocial LinkedIn Data Profiles](https://www.insightsocial.app/docs/api-reference/linkedin/data-profiles) queries stored profiles by handle and documents positions, education, and skills. It costs 40 credits per successful lookup. InsightSocial's Free plan shares [500 monthly credits](https://www.insightsocial.app/facts) between the API and exports, or up to 12 such lookups if the entire allowance is available for this route. This is a candidate for measuring first-lookup latency. Free-account access to the route, headline and photo availability, source freshness, and permission to display results on the public demo remain to be verified.
- [LinkdAPI Full Profile](https://linkdapi.com/help-center/linkdapi-integration-guide#understanding-linkdapis-get-full-profile) documents the required fields in one response. The [100 free signup credits](https://linkdapi.com/) are a finite trial allocation, suitable for evaluating coverage if the use is permitted.
- A [LinkedIn member data export](https://www.linkedin.com/help/linkedin/answer/a1339364/down-your-account-data) offers an alternative with no third-party data API. LinkedIn documents Profile, Positions, Education, and Skills categories. Headline and optional photo availability must be checked in a real export. With the interviewer's approval, the viewer could import the member's files, or retain URL lookup for a limited set of snapshots that their owners have approved for the demo. In the latter case, the normalized URL identifies the provided snapshot and the UI shows the snapshot date. Both options require agreement on the supported input and coverage before implementation.

### Puppeteer assessment

[Puppeteer](https://pptr.dev/guides/configuration) runs a browser and can read the DOM after page scripts execute. It can improve coverage where an eligible source supplies required fields through permitted client-side rendering. The direct LinkedIn probe received HTTP `999` before parsing, so it did not establish that missing JavaScript rendering caused the failure. LinkedIn's [User Agreement](https://www.linkedin.com/legal/user-agreement#donts) restricts automated profile extraction.

The local Node 24 runtime meets Puppeteer's [Node requirement](https://pptr.dev/guides/system-requirements). Deploying adds a browser binary and system dependencies. [Render Free](https://render.com/docs/compute-plans) provides 0.1 CPU and 512 MB RAM, and [spins down after 15 idle minutes](https://render.com/docs/free).

On December 28, 2026, a synthetic localhost page added two skills using JavaScript after the initial HTML loaded. One local measurement per path used Node 24 and Chrome 159. Both paths parsed with Cheerio, so the difference was whether a browser rendered the page first.

| Path | Skills found | Wall time |
| --- | ---: | ---: |
| Fetch + Cheerio | 0 | 39 ms |
| Puppeteer + Cheerio, new browser | 2 | 1,507 ms |
| Puppeteer + Cheerio, browser reused with a new page | 2 | 1,413 ms |

Chrome startup in the cold measurement took 1,353 ms. These isolated local results show the effect of rendering on the fixture. Profile coverage on LinkedIn, latency on a permitted live source, and peak memory on Render remain unverified. Current decision: keep Puppeteer out of the live lookup until an authorized source demonstrates additional required fields and acceptable latency and memory on the target host.

### EnrichGrid latency check

The developer reported that a one-profile run from Apify Console took too long for an interactive lookup. The exact run time was not recorded. On December 28, 2026, two requests to EnrichGrid's [single-profile HTTP endpoint](https://apify.com/enrichgrid/linkedin-profile-scraper#real-time-api-standby) for the approved Sample A timed out before any HTTP status arrived, first at 12.003 seconds and then at 90.002 seconds. No profile was returned within either measurement window, so field coverage remains unverified. Apify reported a $5 monthly limit. Recorded monthly usage rose from about $0.00226 to $0.00504 across the longer test window. These are account-level readings, so the increase is not an itemized charge for the request. Apify [counts platform usage for single-tenant Server Actors](https://docs.apify.com/actors/monetize/pay-per-event) on top of event charges.

In Apify Console, create a token under **Settings → API & Integrations** and confirm the account is on Free. Set `APIFY_TOKEN` in the local `.env` or enter it when prompted. From the repository root, run the following in zsh and enter one permitted test profile. The output gives HTTP status, elapsed time, and a small coverage summary. Compare the slug locally with the input before recording a result.

```zsh
(
  setopt pipefail
  if [[ -z "${APIFY_TOKEN:-}" && -f .env ]]; then
    APIFY_TOKEN=$(node --env-file=.env -p 'process.env.APIFY_TOKEN ?? ""') || exit 1
  fi
  if [[ -z "${APIFY_TOKEN:-}" ]]; then
    read -rs 'APIFY_TOKEN?Apify token: '
    printf '\n'
  fi
  read -r 'PROFILE_URL?LinkedIn profile URL: '
  [[ -n "$APIFY_TOKEN" && -n "$PROFILE_URL" ]] || exit 1

  printf 'Authorization: Bearer %s\nContent-Type: application/json\n' "$APIFY_TOKEN" |
    curl --silent --show-error --fail-with-body --max-time 90 --header @- \
      --data "$(jq -nc --arg url "$PROFILE_URL" '{profile_url: $url}')" \
      --write-out '%{stderr}HTTP %{http_code} | first byte=%{time_starttransfer}s | total=%{time_total}s\n' \
      'https://enrichgrid--linkedin-profile-scraper.apify.actor/v1/enrich/single' |
    jq '
      def has_text: type == "string" and length > 0;
      def count_items: if type == "array" then length else null end;
      [.. | objects | select(has("slug") and has("first_name"))][0] as $profile
      | if $profile == null then
          {profileFound: false, responseKeys: (if type == "object" then keys else [] end)}
        else $profile | {
          slug,
          namePresent: ([.first_name, .last_name] | any(has_text)),
          headlinePresent: (.headline | has_text),
          photoUrlPresent: (.photo_url | has_text),
          experienceCount: (.sections.experiences | count_items),
          educationCount: (.sections.educations | count_items),
          skillsCount: (.sections.skills | count_items)
        } end'
)
```

Use a different permitted sample from the Console run because the original may already be cached. Compare the returned counts and headline flag with the fields the sample is known to have. `0` is an empty array in the response and `null` means there was no usable array. Check that a present photo URL actually loads before counting it as a usable photo. The 90-second diagnostic timeout allows the probe to measure a slow lookup. Use observed times and Apify Usage to decide whether to integrate.

### Next source check

In the [InsightSocial Playground](https://www.insightsocial.app/docs/testing-your-integration), find `GET /v1/linkedin/data/profiles` and use a permitted sample handle. Start with `dry_run=1` to see the credit estimate. Then verify that the route is available on Free and make one real lookup. Record latency, credits used, the record's update time if supplied, a matching identity, and actual values or counts for name, headline, optional photo, experience, education, and skills. The estimate does not establish coverage or successful Free-plan access. Verify public display permission and enough monthly usage for the demo before building the live provider.

On December 28, 2026, the CLI confirmed a Free account with 500 credits and quoted 40 credits for the stored-profile endpoint. Two approved lookups for Sample A returned the same temporary capacity error and each reported zero credits charged. The commands took 5.28 and 3.64 seconds including CLI startup. No profile was returned, so field coverage and successful lookup latency remain unverified. This endpoint is on hold as a live source pending a successful lookup.

The CLI also described `GET /v1/linkedin/profile/all`, a separate route that accepts a full URL and documents experience, education, and skills in one response. A `dry_run=1` request using a synthetic URL returned a quote of 50 credits for one profile, used zero credits, and reported 500 remaining.

Two approved Fetch requests to `/v1/linkedin/profile/all` for Sample A returned HTTP `200` and `success: true` in 4.404 and 4.546 seconds. Both responses reported `cached: false` and cost 50 credits each. During the second request, the returned LinkedIn URL and handle matched the input. The response contained both names, a headline, 4 experience entries, 1 education entry, and 15 skills. The photo URL responded to `HEAD` with HTTP `200` and an image content type. Personal values were excluded from the recorded result.

On December 29, 2026, a lookup for a different approved profile, Sample B, also returned a matching URL and handle, a name, headline, photo URL, 4 experience entries, 1 education entry, and 27 skills. The MCP call took 10.7 seconds end to end, including connector overhead, and cost 50 credits (`cached: false`). The photo URL was present, and image retrieval was not measured in this run. Two distinct profiles have now returned all requested field groups.

An offline replay of the saved Sample B response verified that the mapper preserves the requested identity and returns the name, headline, HTTPS photo URL, 4 experience entries, 1 education entry, and 27 skills. Repository test fixtures use synthetic values and follow the field names and types observed in that response.

The Free balance is 350 out of 500 credits after Sample B, with the next reset on January 1, 2027. At the observed price, the allowance supports up to 10 uncached lookups per month if no other feature uses it.

[InsightSocial's terms](https://www.insightsocial.app/terms) allow API output in a customer's own products subject to third-party rights, source terms, and applicable law. Public display of the selected fields for the demo still needs verification. If the source is approved and the shared quota is enough, the first backend slice will validate the URL, map only the required professional fields to the shared schema, and cover the lookup route with a stub provider. The live key belongs in the server environment.

### Local PoC checks

```sh
npm --prefix poc ci
npm --prefix poc run typecheck
npm --prefix poc test
```

### PDL coverage probe

Copy `.env.example` to `.env` at the repository root and set `PDL_API_KEY` locally. Use a profile you are permitted to send to PDL. On a deployed backend the key belongs in the host's server-side environment. The tests use synthetic responses and run without provider credentials.

```sh
npm --prefix poc run probe:pdl -- 'https://www.linkedin.com/in/YOUR_TEST_HANDLE'
```

The probe compares the returned LinkedIn URL with the requested URL. It prints field-presence flags and entry counts for a matching record. A `null` count means the field was unavailable. A `0` count means PDL returned an empty list. A `no-dataset-match` result is limited to PDL's dataset. Actual field accuracy and coverage must be checked with permitted live samples.
