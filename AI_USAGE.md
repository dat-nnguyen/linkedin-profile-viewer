# AI usage

ChatGPT assisted with planning and comparing data sources and stack options. The developer discarded the proposed database, ORM, and app authentication because the viewer has no accounts or persistent profile history.

Codex helped build the initial Fetch and Cheerio PoC and its checks against synthetic HTML on localhost. The developer inspected the live redirect's `Location` header and found that LinkedIn removed the trailing slash. Codex corrected its initial URL normalization and updated the test. The next request returned `999`, so profile retrieval and field coverage remain unverified.

Codex checked PDL's request and field documentation and added a credential-free environment example and a PDL coverage probe with synthetic response tests. The probe measures job title separately from the premium headline field.

Codex ran a temporary Puppeteer comparison on synthetic localhost HTML, using the same Cheerio parser for the raw response and rendered DOM. It recorded local field counts and timings in the README.

The developer wrote the application URL validator. Codex reviewed it, then added exact hostname validation and handled malformed percent escapes at the developer's request. Codex added a Vitest suite under `tests/unit` and verified all 15 cases and TypeScript type checking.

Codex added ESLint and a GitHub Actions workflow for clean npm installs, lint, TypeScript checking, and unit tests. Codex switched from ESLint 9 to ESLint 10 after npm flagged version 9 as unsupported.

The developer created the Express app and server entry point. Codex fixed the missing validator import, the `typeof input` guard, and the Express handler annotations. Codex added Supertest coverage for the lookup route and updated the test command to include it.

The developer wrote and exported the Zod profile schema and inferred TypeScript type. Codex reviewed the schema, reused the LinkedIn URL validator, added HTTPS photo validation and nested schemas for experience and education, and tested them with synthetic profiles.

At the developer's request, Codex added integration tests for the provider-backed lookup using synthetic profiles. The tests cover canonical URLs, response validation, mismatched profiles, provider rejections, and completeness metadata. The developer is implementing the remaining route behavior.

At the developer's request, Codex separated Express setup, HTTP handling, and lookup logic into an app, controller, and service. Codex moved the identity check after successful Zod parsing, completed the response metadata, and added coverage for a missing optional photo.

The developer defined the provider error. Codex corrected its class name and type-only import, then added the integration test for `PROFILE_NOT_FOUND` ahead of the HTTP mapping.

The developer added the service check for typed provider errors. Codex included the provider error code in the service result type and mapped `PROFILE_NOT_FOUND` to HTTP 404 in the controller.

At the developer's request, Codex expanded the provider error integration test to cover 403, 404, 429, and 504 with synthetic provider errors. The developer implemented the remaining error codes and HTTP mappings.

The developer wrote the initial InsightSocial identity mapper. Codex reviewed it, added JSDoc for the mapper and lookup boundaries, documented the unverified fixture keys, and added unit tests for valid and invalid synthetic payloads.

The developer added the schemas for headline and photo. Codex added tests that exposed discarded parse results and connected each result to the mapped profile. The tests verify that an invalid headline or photo does not discard the other valid field.

The developer wrote experience mapping. Codex fixed the field and method spellings, restored the existing headline and photo mapping, and tested experience items, empty lists, missing lists, and invalid source field types with synthetic data.

The developer implemented education mapping. Codex reviewed the input schema and mapper, updated the JSDoc, and added synthetic unit tests for partial education items, empty or missing lists, and invalid source field types.

The developer added the skills field to the source schema. Codex completed the mapping for the provisional string-list shape, updated JSDoc, and added synthetic tests for valid, empty, missing, and malformed lists.

The developer scaffolded the InsightSocial HTTP provider. Codex completed JSON parsing, error classification, and profile mapping, documented the provider with JSDoc, and tested it with injected Fetch responses.

Codex added a Supertest case that exercises Express, the profile service, the InsightSocial provider, and the mapper together with a synthetic upstream Fetch response.

The developer began wiring InsightSocial into the server entry point. Codex corrected the import and environment access, passed the optional provider to the Express app, and kept the environment example credential-free.

Codex inspected field names and types in a locally saved InsightSocial profile response, corrected the mapper paths for headline, avatar, company name, and skill name, and updated synthetic fixtures to match the observed structure.

Codex built the React lookup form and profile view, wired them to the shared Express contract, and added Vite development proxy and Tailwind workspace configuration.

Codex checked the saved InsightSocial response and extended the mapper and profile view to show available dates, employment type, and role descriptions, with tests based on synthetic values.

Codex configured Express to serve the React build alongside the lookup API, added a liveness endpoint and integration test, and documented the common startup command for local and hosted use.

At the developer's request, Codex wrote backend cache integration tests before the implementation. Codex verified the six expected failures in a normal test run, then marked those cases with `it.fails` for CI. The fixtures use an injected cache double, synthetic profiles, and a controllable clock for expiration.

Codex implemented cache-aside through the injected profile cache, added a bounded fallback for cache errors, and combined concurrent lookups for the same key within an app instance. The existing cache contract tests now run as regular tests.

Codex wired the MemJS cache adapter and added opt-in browser session restoration for the latest successful lookup. Both use the original one-hour retention window. Tests use synthetic profiles.

Codex added a Docker build for Express and loopback-only Memcached, with a memory cap for the cache and a credential-free build context.
