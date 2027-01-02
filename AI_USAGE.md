# AI usage

I used ChatGPT to compare approaches and learn the implementation in stages. I used Codex for repository review, code changes, tests, documentation, and Docker verification. InsightSocial's CLI and MCP connector were used for approved provider evaluation. The running app uses the InsightSocial HTTP API through the server.

## Contributions

| Area | Developer and AI contributions |
| --- | --- |
| Planning and data research | ChatGPT helped compare candidate sources, narrow the stack, and plan the work. I ran initial profile checks and reviewed the direction. Codex added the early Fetch/Cheerio and PDL probes, ran a Puppeteer comparison on synthetic HTML, and recorded the source evidence now summarized in the README. |
| Backend and tests | I wrote the initial URL validator, Express setup, Zod schema, parts of the provider error flow, and initial mapper code. Codex reviewed and corrected them, separated the controller from the lookup service, completed the HTTP adapter and error coverage, and added Vitest and Supertest tests. |
| Mapping and UI | I implemented field mapping in steps. Codex checked the actual response structure, adjusted the mapper and synthetic fixtures, built the React viewer, and added display of provider-supplied dates, employment types, and descriptions. |
| Cache and deployment | At my request, Codex wrote cache integration tests first, then added the cache-aside implementation, Memcached adapter, and session restoration. Codex tested expiry and fallback behavior, configured Express to serve the frontend, and built and smoke-tested the Docker image using synthetic upstream data. |
| CI and project cleanup | Codex set up GitHub Actions, rewrote the README and this file, and removed the standalone probes and HTML roadmap after the investigation. |

## Suggestions rejected or corrected

- **Database, ORM, and app authentication.** ChatGPT proposed a broader stack during planning. I dropped those pieces because the viewer works with a single submitted URL and has no accounts or persistent profile history. Temporary reuse is handled by Memcached and the browser session.
- **Trailing-slash assumption in the direct HTML probe.** The first probe's URL normalization assumed a trailing slash. I checked the live `Location` header and found that LinkedIn redirected to the path without one. Codex corrected the normalization and the test. The follow-up `999` result ruled out treating that attempt as evidence of working extraction.
- **Provisional field names in the mapper.** Early guidance assumed a string list for skills and used provisional keys for headline, photo, and company. Codex inspected the shape of a saved authorized response and corrected the mapping to use `data.headline`, `author.avatar_url`, `company.name`, and `{ skill }` entries. The updated tests use invented values with those field names.

The source investigation established coverage on two approved profiles. The automated tests exercise the app with synthetic profiles and stubbed providers and cache behavior. The Docker smoke test used real local Memcached with a synthetic upstream response.
