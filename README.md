# LinkedIn Profile Viewer

[![CI](https://github.com/dat-nnguyen/linkedin-profile-viewer/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/dat-nnguyen/linkedin-profile-viewer/actions/workflows/ci.yml)

Paste a LinkedIn personal profile URL to view the person's name, headline, experience, education, skills, and photo when available. This take-home project uses InsightSocial for live lookups. Visitors use the viewer without signing in. The server operator supplies the InsightSocial key and all visitors share its quota.

## Local setup

Use Node.js 24 and npm. Run these commands from the repository root.

```sh
npm ci
cp -n .env.example .env
```

Set `INSIGHTSOCIAL_API_KEY` in the root `.env` for live lookups. Keep this key on the server. The UI, health endpoint, and automated checks can run without a key. A lookup without a configured key returns `SOURCE_UNAVAILABLE`. [InsightSocial API quickstart](https://www.insightsocial.app/docs/quickstart)

Start Express and Vite in separate terminals.

```sh
npm run dev:server
```

```sh
npm run dev:client
```

Open the URL printed by Vite. Its development proxy sends `/api` requests to Express on port 3000. Stop the development server before running the production build on the same port.

```sh
npm run build
npm start
```

Open `http://localhost:3000` and check `GET /api/health` for server liveness. The health check does not spend provider credits or measure provider availability.

### Optional cache

Enable `PROFILE_CACHE_ENABLED=true` when your source permits temporary storage. This lets the browser restore the most recent successful lookup on reload in the same tab. To cache repeat lookups on the server as well, run Memcached and set `MEMCACHED_SERVER=127.0.0.1:11211` in `.env`, then restart Express.

```sh
docker run --rm -p 127.0.0.1:11211:11211 memcached:1.6
```

## Data source decision

The app uses **InsightSocial `GET /v1/linkedin/profile/all`**. It accepts a full profile URL and supplies the required field groups in one JSON response. Two distinct approved samples returned matching profile URLs, names, headlines, photos as URLs, experience, education, and skills. This was enough to demonstrate the take-home flow with one server request and a mapper. The sample is too small to estimate coverage or latency for arbitrary profiles. [Endpoint reference](https://www.insightsocial.app/docs/api-reference/linkedin/profile-all)

### Evidence from the investigation

Three approved single-profile calls on December 28–29, 2026 each reported 50 credits used and an upstream cache miss. Only field presence, counts, and timings are recorded here.

| Sample | Measured lookup time | Expected field groups | Photo check |
| --- | --- | --- | --- |
| A | 4.404 s and 4.546 s using Fetch | Name, headline, 4 experience entries, 1 education entry, 15 skills | The URL returned HTTP 200 and an image content type on a HEAD request |
| B | 10.7 s end to end through MCP, including connector overhead | Name, headline, 4 experience entries, 1 education entry, 27 skills | URL present, image retrieval unmeasured |

An offline replay of Sample B confirmed that the mapper retained those groups and the matching profile URL. The repo uses synthetic test fixtures based on the observed response shape. The Fetch and MCP timings describe different measurement paths and provide no production latency estimate.

### Other options evaluated

| Option | Evidence and decision |
| --- | --- |
| Official LinkedIn Profile API | Access is scoped. The documented lookup of another member requires a Person ID available within the authorized integration, so this route did not meet the arbitrary URL requirement. [LinkedIn Profile API](https://learn.microsoft.com/en-us/linkedin/shared/integrations/people/profile-api) |
| Direct Fetch + Cheerio | Lightweight HTML parsing. Sample A returned a `301` to the URL without a trailing slash, then `999` on that URL. No usable profile reached the parser, so this approach did not establish live coverage. Automated retrieval is also subject to LinkedIn's restrictions. [LinkedIn User Agreement](https://www.linkedin.com/legal/user-agreement#donts) |
| Headless browser | A synthetic page added two skills through JavaScript. Fetch + Cheerio found zero in 39 ms, while Puppeteer + Cheerio found both in about 1.4–1.5 s in isolated local runs. That showed the value of rendering on pages we can access. Live LinkedIn coverage remained unverified, and Chrome added startup and hosting overhead. [Puppeteer configuration](https://pptr.dev/guides/configuration) |
| People Data Labs | Person Enrichment accepts a profile URL. Its field documentation distinguishes job title from the premium headline field. The probe used synthetic checks, and live coverage of the required fields on Free remained unverified. [Person Enrichment](https://docs.peopledatalabs.com/docs/person-enrichment-api) · [Field bundles](https://docs.peopledatalabs.com/docs/person-data-field-bundles) |
| EnrichGrid on Apify | Two approved single-profile requests timed out before an HTTP status arrived, at about 12 s and 90 s. No profile was available to assess. Metered usage and the observed waits made this a poor fit for the interactive demo. [EnrichGrid actor](https://apify.com/enrichgrid/linkedin-profile-scraper) |
| InsightSocial stored profiles | Two approved requests to `/v1/linkedin/data/profiles` returned temporary capacity errors with zero credits charged. The stored-profile route yielded no coverage evidence, so the app uses the separate `/profile/all` route. [LinkedIn endpoint catalogue](https://www.insightsocial.app/docs/platforms/linkedin) |
| Social Fetch | The public viewer was the interaction benchmark. The API documents the required groups in one lookup, but the signup allowance is finite and shared through the app's key. It was assessed from documentation and excluded as a recurring free source. [Viewer](https://www.socialfetch.dev/tools/linkedin-profile-viewer) · [LinkedIn API](https://www.socialfetch.dev/docs/platforms/linkedin) · [Pricing facts](https://www.socialfetch.dev/facts) |
| LinkdAPI | Full Profile was a documented candidate. Its signup credits supported evaluation, with recurring free capacity and actual field coverage left unverified. [Profile lookup documentation](https://linkdapi.com/blog/profile-lookup-api) |
| LinkedIn member export | A member can provide their own exported data. An import flow would require the files up front, which changes the arbitrary URL workflow. [LinkedIn data export](https://www.linkedin.com/help/linkedin/answer/a1339364/down-your-account-data) |

### Limits and risks

- **Quota and abuse.** The tested Free account had 500 monthly credits shared with exports. At the observed single-profile cost of 50 credits, that funds up to 10 charged lookups if the whole allowance is available. Different URLs can exhaust the allowance quickly. Check the current plan and balance in the provider dashboard or via `GET /v1/credits`. [InsightSocial credits](https://www.insightsocial.app/docs/credits)
- **Coverage and freshness.** InsightSocial controls which fields it returns and how recently they were collected. The viewer labels unavailable fields, preserves empty lists, and falls back to initials if a photo URL is absent or the image fails to load. A provider payload change may reduce coverage or cause a lookup to fail validation.
- **Availability and latency.** Cache misses depend on one upstream service. The adapter bounds the request to 15 seconds and distinguishes reported not-found and rate-limit errors, timeouts, and invalid data. A cold Render instance adds separate startup latency. [Render Free limitations](https://render.com/docs/free)
- **Rights and retention.** The backend sends the submitted profile URL to InsightSocial and displays a subset of returned professional data. Review the scope of permitted public display and retention for your deployment. The optional cache flag defaults to off. A provider response establishes data availability, while display and retention depend on the applicable source terms and rights. [InsightSocial terms](https://www.insightsocial.app/terms) · [LinkedIn User Agreement](https://www.linkedin.com/legal/user-agreement#donts)

## Architecture

```mermaid
flowchart TD
    Form["React form"] --> Controller["Express POST /api/profiles/lookup"]
    Controller --> Service["Lookup service validates and normalizes the URL"]
    Service --> Cache{"Valid result in Memcached?"}
    Cache -->|Hit| Response["Return profile and metadata"]
    Cache -->|Miss or cache unavailable| Provider["Call InsightSocial via Fetch"]
    Provider --> Mapper["Map JSON and validate with Zod"]
    Mapper --> Identity["Check identity and cache the successful result if enabled"]
    Identity --> Response
    Response --> View["React profile view"]
```

- [URL validator](src/validators/profile-url.ts) accepts HTTPS person URLs on the exact LinkedIn hosts, canonicalizes the host, and removes query strings, fragments, and the trailing slash. The server calls a fixed InsightSocial endpoint using the normalized URL as a parameter and rejects redirects.
- [Controller](src/controllers/profile-lookup.ts) translates service results into HTTP responses. The [lookup service](src/services/profile-service.ts) coordinates the provider and cache and checks that the returned profile URL matches the request. [App setup](src/app.ts) accepts injected dependencies for Supertest. [Server startup](src/server.ts) wires dependencies from the environment and opens the port.
- [Provider and mapper](src/providers/) handle upstream HTTP and convert InsightSocial JSON into the shared [Zod schema](src/profile.schema.ts). A name and matching identity are required. A nullable field with `null` is unavailable, and `[]` represents an empty list supplied by the source. Missing headline, experience, education, or skills produces a partial profile. A missing photo is optional.

### Key decisions and trade-offs

| Decision | Benefit and trade-off |
| --- | --- |
| Single provider behind a small interface | One request keeps the lookup flow understandable, and tests can inject a stub. Availability, coverage, and billing depend on InsightSocial. |
| Explicit mapper and shared runtime schema | The React UI depends on a stable profile shape. Changes to upstream keys or types require updates to the mapper and its tests. |
| Same-origin production app | Express serves the built React client and the API from one service. Frontend and backend deploy together. |
| Memcached with cache-aside | The cache key combines provider and normalized URL. Successful entries have a one-hour TTL, repeated hits avoid upstream calls, and overlapping identical lookups share work within an app instance when the server cache is configured. Cache failures fall through to the source. Entries can disappear on eviction, restart, or spin-down, and reuse can show older details until expiry. |
| One recent result in `sessionStorage` | A reload can restore the result in the same tab without an API call. The client checks the original one-hour expiry on restore and replaces the entry on a successful new lookup. Express sends `Cache-Control: no-store` to keep lookup responses out of HTTP caches. |

## Tests and deployment

```sh
npm run lint
npm run typecheck
npm run build
npm test
```

Vitest covers URL normalization, the response schema, the mapper, the upstream adapter, and both cache layers. Supertest covers API responses across validation, provider errors, identity matching, partial results, and cache reuse and failure. Tests run with synthetic data and stubbed dependencies. [GitHub Actions](.github/workflows/ci.yml) performs a clean install and runs all four commands on pushes and pull requests.

For a Render Free Web Service connected to `main`, set `INSIGHTSOCIAL_API_KEY` in the service environment and use `/api/health` as the health check path. For the native Node runtime, use Node.js 24, build with `npm ci --include=dev && npm run build`, and start with `npm start`. Express reads Render's `PORT`.

For server caching in the same Free service, select the Docker runtime and the root `Dockerfile`. With `PROFILE_CACHE_ENABLED=true`, the startup script runs Memcached on `127.0.0.1:11211` with a 32 MB cap, alongside Express on the public port. A local image smoke test verified the UI, health endpoint, and repeat lookups against real Memcached with a stubbed upstream. The hosted Docker rollout still needs verification. [Render runtime settings](https://render.com/docs/native-runtimes)

## What I would build with more time

1. Add an application-side request budget for the public endpoint, plus operator-only alerts for quota, upstream failures, and latency. Record aggregate metrics without profile URLs or response bodies.
2. Measure field coverage, image availability, and latency on a larger approved sample. Use those results and the actual recurring budget to decide whether a second provider is worthwhile.
3. Add Playwright coverage for lookup, partial results and failed images, error states, and reload with a stubbed backend. Verify the Render Docker rollout, cold starts, and the public demo URL from a signed-out browser.
4. Improve presentation of overlapping roles or nested experience where the provider supplies reliable structure. Consider JSON export after checking redistribution rights.

See [AI_USAGE.md](AI_USAGE.md) for AI contributions and corrections made during development.
