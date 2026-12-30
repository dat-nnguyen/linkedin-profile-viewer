# LinkedIn Profile Viewer — Project Context

**Purpose:** take-home interview project.  
**Deadline:** three days (relative Day 1–3; approximately 9 focused hours/day).  
**Status:** planning only. No live data source, complete scraper, tests, CI/CD or deployment has been verified. `roadmap.html` is the human-facing checklist. This document records agreed decisions from the planning conversation, not implementation results.

## 1. Interview brief and success criteria

Build a web app in which a user pastes a LinkedIn profile URL and sees that person's professional information. LinkedIn does not offer a freely available, unrestricted profile API for arbitrary profile URLs. The assignment specifically evaluates the investigation, selection, and honest explanation of a data source.

### Must-have

- Input accepting and validating a LinkedIn person profile URL.
- Retrieve real profile data for the URL by an investigated, selected method. A mock is for tests/development, not a substitute for live functionality.
- README section covering data options investigated, selected method and reasoning, risks, and limitations.
- Profile page showing name, headline, photo if available, experience, education, and skills. Clearly label fields not supplied by the source; report actual completeness rather than claiming missing requirements are met.
- Clear text states for loading, invalid URL, profile not found, and data-source errors (plus partial data where applicable).
- Readable at phone and desktop sizes without horizontal scrolling. Header first, then experience, education, and skills. Minimal design is acceptable.

### Optional (stretch goals, not blockers)

1. Cache repeated lookups using **Memcached**, when source storage terms permit.
2. Export JSON; one-page PDF is optional and lower priority.
3. Skeleton loading / simple experience timeline if time permits.
4. Profile comparison, dark mode, logos, PDF export: defer unless all must-haves are complete. Avoid adding extra UI or scope solely to fill time.

### Required engineering and delivery

- TypeScript; React frontend; Express backend. Free tiers only, zero-cost operation; no keys in repository; `.env.example` must contain safe placeholders only.
- Unit tests for core logic, e.g. URL validation and profile mapping, with external services mocked.
- Integration tests for at least one full API flow; data source stubbed, no keys required. A browser E2E test with Playwright is a bonus (Cypress not needed).
- GitHub Actions CI must run install, lint, typecheck, unit tests, and integration tests on **every push and pull request**. Required status checks must block merging to `main` if a check fails. Build checks are helpful. Add deployed URL and CI badge to README.
- Merging to `main` automatically deploys to a free host accepted by the interviewer; proposed host is Render. Use safe GitHub/host secrets; never commit actual credentials.
- Public GitHub repository, with small coherent commits throughout the project rather than a single dump (assignment says over the week; candidate has three days). Do not fabricate dates or commit history.
- Send public repository URL, deployed app URL, and accessible 5–10-minute unlisted video URL. Video: introduce yourself; demo; explain data acquisition and technical details; discuss choices, trade-offs and future improvements. README also covers setup, architecture, decisions, and next steps.
- AI is allowed. `AI_USAGE.md` must name tools and parts used, with a real example of a rejected or corrected AI suggestion. Candidate must understand every line. In a 60-minute video interview, interviewers may select files to explain and request a live change.

### Scoring (100 points)

| Area | Points |
| --- | ---: |
| Understanding in interview (below 15/30 means no offer) | 30 |
| App works end to end and meets UI expectations | 20 |
| Data acquisition, choice, and honest risk/limit assessment | 15 |
| Tests and CI/CD | 15 |
| Code quality | 10 |
| README and AI_USAGE.md | 10 |

Prioritize data feasibility, an understandable end-to-end implementation, tests, and delivery before polish.

## 2. Final agreed tech stack

| Layer | Choice | Reason / trade-off |
| --- | --- | --- |
| Language | TypeScript | Required; shared compile-time types |
| Frontend | React + Vite + Tailwind CSS | Simple responsive SPA; no SSR required |
| Client data/state | Native Fetch + React state | No need for global store or query library at this scope |
| Backend | Node.js + Express | User's preferred lightweight REST API stack |
| HTTP | Native Fetch | Small dependency surface; bounded requests |
| HTML extraction | Cheerio | Lightweight parsing of accessible, permitted HTML; does not execute JS |
| Runtime validation | Zod + built-in URL API | Validate untrusted input/data; TS alone cannot validate runtime data |
| Cache (P1) | Memcached + `memjs` | Learn external cache service, TTL, cache-aside; extra deployment work |
| Basic security | Helmet, express-rate-limit | Public endpoint without app authentication |
| Error diagnosis | `console.error` only if useful for server failure | No logging system/framework; do not include personal data or tokens |
| Unit / integration | Vitest + Supertest | Deterministic core logic and API flow |
| Browser E2E (bonus) | Playwright | One or two focused end-to-end tests; use stubbed data |
| Package management | npm workspaces | Shared schema with small monorepo |
| Code quality | ESLint + Prettier | Maintain readable source |
| Containerization | Docker for Memcached deployment | Proposed co-located setup; validate on host before depending on it |
| CI/CD | GitHub Actions | Required automated checks and merge gate |
| Hosting | Render free web service | One deployed URL; Express serves Vite static build; cold start/quota limitations |

Explicitly **out of scope:** app authentication, database, ORM/Drizzle, Redis, Node-cache, dedicated logger/Pino, Cypress, NestJS, Next.js, microservices, queues, production browser orchestration, broad provider-manager abstractions. Do not introduce extra dependencies without need. The original stack considered many of these and was deliberately simplified for the interview/deadline.

## 3. Data acquisition decision and go/no-go gate

### Selected initial hypothesis — NOT verified

Start with **HTTP Fetch + Cheerio**, retrieve permitted HTML, classify the HTTP response, and extract the public information actually available. This is low-CPU and easier to deploy/test than rendering a browser, and fits the desired learning goals. However, it may not satisfy LinkedIn-specific permission, access, coverage or availability requirements. Treat this as an explicitly conditional PoC, not a claim of an operational data source.

LinkedIn's official API offers authorized, scoped access; there is no general unrestricted lookup of arbitrary people via URL. Its terms restrict automated scraping; public visibility is not permission to collect or distribute data. A provider's advertised capability or a free API trial is not evidence of permission, sufficient data coverage, or unlimited zero-cost use. Social Fetch describes server-side public profile lookup and JSON output; its internal technical stack/method is not verified. Do not claim that this project replicates its coverage or uses its methods.

### Alternatives investigated during planning

| Option | Benefit | Limit / risk / decision |
| --- | --- | --- |
| Official LinkedIn OAuth/API | Authorized access within scope, stable contract | Does not satisfy arbitrary profile URL; no app login requested |
| Direct HTTP + Cheerio | Lightweight, straightforward parsing and tests | Access restrictions, incomplete/changed markup; verify authorization and actual coverage first |
| Browser rendering (Playwright/Puppeteer) | Executes JS where permitted | More CPU/RAM; does not grant access; only if actual PoC demonstrates permitted dynamic data |
| Private/internal API | May appear structured | Unauthorized use, unstable and session risks; not selected |
| Search index | May show name/headline/snippet | Stale/truncated/identity mismatch, limits on rights and API availability; not a comprehensive profile |
| Licensed/authorized external API | Standard JSON and managed acquisition | Verify license, actual live coverage, free-tier quota; finite free trial alone may not meet zero-cost operation |
| User-provided export | Real data with permission, no acquisition fee | Not equivalent to arbitrary profile URL lookup; only acceptable if interviewer explicitly agrees |
| Mock provider | Deterministic tests | Never pass off as live data |

### First three hours: actual evidence

1. Verify a prospective source's authorization for automated retrieval, processing, and display/caching. Use only permitted sources and suitably approved sample profiles; avoid unrelated personal data. Confirm zero-cost terms and check whether data can be stored/displayed.
2. Evaluate whether it provides meaningful actual data for the URL, including fields below. Record source, date, conditions, HTTP/status/response classification, coverage, time, and failure modes. Do not expose personal info in evidence/fixtures.
3. Distinguish **data present in HTML but not extracted**, **permitted data requiring rendering**, and **data not provided / access restricted**. Cheerio/Playwright cannot make absent or restricted data available. Never use bypasses, session/cookie sharing, fake accounts, proxy evasion or login-wall circumvention.
4. Candidate fields: name, headline, photo optional, experience, education, skills. Measure per-field availability and extraction success on a small approved sample. Do not invent measured results.
5. GO if a real, permitted, zero-cost source provides enough data and demonstrably works. If not, immediately evaluate a permissible alternative and ask recruiter about acceptable finite quota/partial coverage or adjusted scope. Do not use fixture-only mode as a supposed compliant live app. Explicitly document any incomplete requirement.

### Extraction design after a GO

- Native Fetch with timeout, response size safeguards, controlled validated redirects and content-type/HTTP status handling. Classify valid profile vs login/restricted/missing/error; 200 alone is not sufficient.
- Cheerio parse the HTML once. Use only extractors actually needed based on actual source evidence: DOM selectors, Open Graph/metadata, JSON-LD, or embedded public structured data actually supplied in the authorized document. Use JSON.parse/validation for JSON content; do not assume it contains all fields or add speculative private endpoint logic.
- Merge/deduplicate verified fields, normalize to shared Profile schema, validate with Zod. Do not infer missing experience/skills, conflate wrong identities or fabricate values. Track provenance/timestamp/partial coverage.
- Browser rendering is optional if the PoC shows permitted dynamic content is needed, not a generic fallback for denied access or rate limit. No automatic fallbacks intended to circumvent restrictions.
- Keep HTML fixture data synthetic for repeatable tests; no real profile snapshots committed to public repo.

Official references for README investigation (verify applicability before relying on them):
- LinkedIn User Agreement: https://www.linkedin.com/legal/user-agreement
- LinkedIn prohibited software: https://www.linkedin.com/help/linkedin/answer/a1341387
- LinkedIn Profile API access/storage constraints: https://learn.microsoft.com/en-us/linkedin/shared/integrations/people/profile-api
- Social Fetch public product description: https://www.socialfetch.dev/tools/linkedin-profile-viewer
- Render free plan: https://render.com/docs/free ; deploy settings: https://render.com/docs/deploys

## 4. Architecture and implementation direction

Simple modular monolith; no need for a database or authentication because this viewer does not store accounts or histories. Use small testable modules and dependency injection, not overengineering.

```text
React URL form -> POST API -> validation/normalization
  -> ProfileService -> cache.get(normalized key)
      hit: validated permitted cached profile -> JSON
      miss: eligible HTTP provider
          -> response classifier
          -> Cheerio parser/extractors
          -> mapping/normalization + Zod
          -> permitted Memcached cache write
          -> JSON -> React UI
```

Provider abstraction: one real eligible provider (method verified by PoC) and a stub/mock injected in tests. No complex Provider Manager until justified. Separate `app.ts` (Express app creation with injected dependencies) from `server.ts` (bind port) for Supertest.

Recommended layout (adapt only to actual repository needs):

```text
client/src/components/   # form, profile header, experience, education, skills
client/src/services/     # API call
client/src/App.tsx
server/src/controllers/
server/src/services/
server/src/providers/    # provider interface + real provider
server/src/parsers/      # only required extractors, pure mapping where possible
server/src/validators/
server/src/cache/
server/src/middleware/
server/src/app.ts
server/src/server.ts
shared/profile.schema.ts
tests/unit/
tests/integration/
tests/e2e/               # optional
tests/fixtures/          # synthetic, no personal data
.github/workflows/ci.yml
Dockerfile               # only as needed for proposed cache deploy
.env.example
README.md
AI_USAGE.md
```

### API contract (initial proposed shape, refine against actual source)

- `POST /api/profiles/lookup` with JSON `{ "url": "https://www.linkedin.com/in/example/" }`.
- `GET /api/health` for health/smoke tests.
- Success returns a typed profile and metadata. Use a shared Zod schema and infer TypeScript types. Do not call placeholder values real data.

```typescript
interface Profile {
  profileUrl: string;
  fullName: string;
  headline: string | null;
  photoUrl: string | null;
  experience: Experience[] | null;
  education: Education[] | null;
  skills: string[] | null;
}
interface ProfileResponse {
  data: Profile;
  metadata: {
    source: string;
    fetchedAt: string;
    cached: boolean;
    completeness: "complete" | "partial";
    unavailableFields: string[];
  };
}
```

Define `Experience` and `Education` fields once based on the provider's actual supported data, e.g. role/company/school/degree/date information when present. `null` = field unavailable; `[]` = confirmed empty list. Keep types accurate to actual coverage. Name/identity is necessary to treat a response as a profile; do not generate fake identities.

Map errors consistently (do not confuse missing vs inaccessible):

| HTTP | Code | Meaning |
| ---: | --- | --- |
| 400 | INVALID_URL | Malformed or unsupported person profile URL |
| 403 | PROFILE_RESTRICTED | Source denies access |
| 404 | PROFILE_NOT_FOUND | Source confirms profile does not exist |
| 429 | RATE_LIMITED | Application/source limit reached; stop/respect it |
| 502 | INVALID_SOURCE_RESPONSE | Cannot parse/validate response as legitimate profile |
| 503 | SOURCE_UNAVAILABLE | No eligible source or temporary outage |
| 504 | SOURCE_TIMEOUT | Upstream timeout |

Valid profile with genuinely missing fields can return 200 + partial metadata; report incomplete assignment fields honestly. No raw source stack traces or private details in public responses.

### Input security and UI

- Use `new URL()`, only HTTPS; exact LinkedIn host allowlist (`www.linkedin.com`, `linkedin.com` if supported); known person `/in/<handle>` path; reject company/jobs paths, lookalike hosts, unexpected ports and embedded credentials. Normalize trailing slash and unnecessary query/hash. Never use unsafe `includes("linkedin.com")` as a hostname test. If network retrieval is allowed, restrict redirect targets and check the actual destination; mitigate SSRF.
- No auth for viewer, but rate-limit public API; bounded request/response size and time; avoid unnecessary personal data and protect secrets. Do not expose unneeded cache ports or log raw profiles/tokens.
- React form and explicit idle/loading/success/partial/error states. Reset stale result on a new lookup, prevent accidental duplicate submissions, ensure missing photo has fallback, missing fields have direct explanation. Responsive profile header then experience/education/skills; plain text for errors and loading. No horizontal overflow on mobile. Export JSON only if time remains and source permits.

## 5. Memcached stretch goal

No relational database. Cache results are transient, not permanent storage. Use Memcached with `memjs` and the Cache-Aside pattern (only for data the source permits caching).

- Key: hash or otherwise compact normalized URL plus provider/scope where necessary. Same equivalent permitted URL within the same relevant scope can hit cache. Avoid overlong/unsafe keys; do not leak data across authorization contexts.
- Value: JSON serialized validated profile and relevant metadata, with a TTL starting at 3,600 seconds, subject to permitted retention. Set `cached=true` on a cache hit. Do not cache restricted/timeout/invalid responses as profiles. No indefinite retention or unauthorized re-display.
- Miss -> provider -> parse/validate -> cache -> response; hit -> no source call. Handle cache service failure/timeout with bounded fail-open for an otherwise valid lookup. Do not let an unavailable cache crash the whole API.
- Local: Memcached process/container. Proposed free deployment: Memcached and Express co-located inside one Render Docker web service with a startup script/supervisor managing process lifecycle. Memcached binds `127.0.0.1:11211`; Express binds `0.0.0.0:${PORT}` and serves frontend static build. Do not expose Memcached network port publicly. Confirm runtime process startup, health and memory use on host. Render has no guaranteed free dedicated Memcached private service; this co-location is a proposed setup, not an already-tested deployment.
- Memcached is in-memory, volatile; container restarts, spin-downs, TTL/eviction can remove cache entries. This is acceptable for optional caching, not a guarantee to never call source again. Concurrent misses can trigger duplicate calls; singleflight only if time remains. If Memcached deployment takes >2h, ship required app correctly first and document caching as unfinished/disabled rather than secretly swapping technology or claiming it works.

## 6. Testing and delivery plan

| Layer | Minimum cases |
| --- | --- |
| Unit (Vitest) | Valid person URL, wrong scheme/host/path/lookalike domain, URL normalization, response classification, profile extraction/mapping from fixtures, missing fields, schema validation. |
| Integration (Supertest) | Real app + injected stub provider: URL→profile success, 400 invalid, confirmed 404, provider error/timeout. Stub cache for deterministic tests as needed. |
| Cache (P1) | Hit avoids a second provider fetch within TTL; miss; cache unavailable fail-open; optional TTL/integration against local Memcached. |
| Browser E2E (bonus, Playwright) | User enters URL and sees profile from a stubbed test source; add invalid URL/error/loading if time remains. Do not depend on LinkedIn live data. |

Keep tests independent from secrets and external services. Never claim fabricated test/benchmark results. Run and report real checks.

CI: `.github/workflows/ci.yml` on pushes and pull requests, install with lockfile (`npm ci`), lint, typecheck, unit, integration, build; optional browser E2E. Configure required CI status checks and PR policy for protected `main` in GitHub; verify actual status (workflow alone does not block merge). Keep commits small and coherent, review diffs. Never fabricate timing or push unapproved changes.

CD: use a free Render web service linked to `main`; require CI gate, select "After CI Checks Pass" if supported and verified; auto-deploy on approved merge. Express serves Vite build from same public domain (no unnecessary cross-origin setup). Supply a health route. For Memcached plan, test deployment early; use server process port environment variable. Test actual deployed URL, cold start, responsive UI, real supported profile, failure states. No paid plan/API costs. Keep API credentials in host/GitHub secrets, `.env.example` as placeholders, `.gitignore` local `.env`; no keys in repo. Document quota/cold starts and the deployed URL. Before submission confirm CI badge and all links are accessible.

## 7. Three-day execution roadmap (approximately 9 hours/day)

| Day / Priority | Focus | Timebox |
| --- | --- | --- |
| 1 P0 | Data source PoC; GO/NO-GO and evidence before app implementation | 3h max |
| 1 P0 | Workspace setup, types, lint/typecheck/scripts and shared schema | 1h |
| 1 P0 | URL validation, provider interface, HTTP source and response classifier | 1.5h |
| 1 P0 | Cheerio extraction and normalization/fixtures based on verified source | 1.5h |
| 1 P0 | Express API/health and error mapping; curl smoke | 1h |
| 1 P0 | Core unit tests, README data notes, AI_USAGE updates | 1h |
| 2 P0 | React responsive profile UI and form | 2h |
| 2 P0 | API integration, clear states, partial/error UI | 1.5h |
| 2 P0 | Supertest full flow and failure tests with stub | 1.5h |
| 2 P0 | GitHub Actions CI, required checks and PR | 1.5h |
| 2 P0 | Render free deployment, auto-CD, smoke test | 1.5h |
| 2 P1 | Playwright happy-path browser test with stub | 1h |
| 3 P1 | Memcached cache-aside (2h max) and viable Docker deployment | 2h |
| 3 P1 | Cache tests, export JSON or skeleton if time remains | 1h |
| 3 P0 | Final CI/CD checks, deployed app smoke test, responsive QA, secrets audit | 1h |
| 3 P0 | README + AI_USAGE.md, badge/deployed URL/setup/risks | 1h |
| 3 P0 | Review every file and practice a live change | 1.5h |
| 3 P0 | Record and upload 5–10-minute demo video | 1h |
| 3 P0 | Buffer and send three links | 1.5h |

**Day 1 exit:** data source verified or blocker explicitly identified and next permissible alternative decided; basic API + core unit tests. **Day 2 exit:** all must-haves work locally, required CI passes, deployment available. **Day 3 exit:** full evidence, reviewed source, app/CI/CD/docs and video ready. P0 always takes precedence; drop P1 if deadline threatened. Do not postpone the data PoC or deployment until final hours.

## 8. Interview preparation checklist

Learn enough to defend and implement small changes without AI:

- HTTP request/response, Fetch, status, timeout, redirect, HTTP 200 vs real profile, 404 vs 403 vs 429, how classifier works.
- Cheerio `load`, CSS selectors, `.text()`, `.attr()`, `.map().get()`, HTML vs DOM vs Open Graph vs JSON-LD; why Cheerio cannot retrieve unavailable data or execute JS; actual PoC evidence and ethical/access/quality limits.
- TypeScript types vs Zod runtime validation; normalization, optional/nullable data, `null` vs `[]`; schema/API contract and error codes.
- Express middleware/error handler, dependency injection, controller/service/provider, `app.ts` vs `server.ts`, SSRF allowlist, rate limiting.
- React controlled inputs, fetch lifecycle, loading/success/error/partial states, responsive layout.
- Memcached server vs local in-process cache vs persistent database, TCP/client, serialization, TTL, cache-aside, eviction/restart, cache failure, concurrency and why cache does not solve simultaneous misses.
- Unit vs integration vs E2E; mock/stub, deterministic fixtures, provider call-count assertions, why tests don't call live LinkedIn.
- `npm ci`/lockfile, lint/typecheck, CI vs CD, branch protection, deploy host `PORT`, Docker startup/health, free-tier constraints and secrets.
- Justify no auth/database/ORM/logger, no excessive frontend polish, chosen stack vs alternatives. A simple solution you understand is better than a complex one you cannot defend.

Practice live: add optional `location` field to schema/parser/mock/UI and tests; add URL validation lookalike-host test; modify TTL or source error mapping; explain chosen files line by line. Do not rely on AI during practice.

## 9. Submission artifacts

### README

Setup/environment/scripts; architecture and flow; selected data method and alternatives; honest actual PoC evidence, availability, risks, privacy/access limits, source coverage, free-tier/caching limits; tests/CI badge; deployed URL; technical decisions and next steps. Do not claim real data, cache, tests, free-host availability or deployment succeeded until demonstrated.

### AI_USAGE.md

Record tools actually used and tasks. Current planning context: ChatGPT helped investigate provider strategies, evaluate stack, plan architecture and three-day roadmap, draft these files. Candidate rejected extra database/ORM/auth/logger complexity and chose Memcached (with its trade-offs). This is a genuine rejected planning recommendation, not a claimed code fix; include a real code correction/rejection if one occurs during implementation. Add Codex usage truthfully as work proceeds. Review every submitted line and run checks.

### Video (5–10 minutes; example sequence)

- 0:00–0:45: introduction and purpose.
- 0:45–2:30: actual app demo with valid URL, invalid/error states and responsive profile; partial coverage honestly shown.
- 2:30–5:00: data acquisition choice, source, actual evidence, classifier/Cheerio/Zod, risks.
- 5:00–6:30: cache if completed, test examples, CI/CD.
- 6:30–8:00: trade-offs, what would improve with more time.

Check video viewable by anyone with link; avoid exposing secrets or unnecessary personal data. Email public GitHub URL, deployed app URL, and video URL. Verify from a signed-out/private browser. Do not send until actual app status and limitations are accurately communicated.
