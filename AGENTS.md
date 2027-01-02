# AGENTS.md

## Mission and context

- This is a take-home interview project: LinkedIn Profile Viewer. The developer must understand every submitted line and be ready to explain it and make a live change.
- Read `PROJECT_CONTEXT.md` for the interview brief, scope, acceptance criteria, and original plan. Consult `README.md` for the implemented architecture, data-source evidence, setup, and limitations.
- Prioritize working must-haves and interview understanding over stretch goals or architecture complexity. Implement one approved phase at a time; do not start the next phase automatically.

## Agreed technology and boundaries

- TypeScript throughout; React + Vite + Tailwind CSS frontend; Express backend; native Fetch, Zod (runtime schema validation), npm workspaces. Fetch + Cheerio was investigated as an HTML extraction option.
- Memcached + `memjs` is the chosen optional caching strategy; Docker is for the proposed Memcached deployment. Use Vitest, Supertest, Playwright (browser E2E is a bonus), ESLint, Prettier, GitHub Actions, and Render free tier.
- No database, ORM, app authentication, Redis, Node-cache, dedicated logger, Cypress, or microservices. Do not introduce new major technologies or dependencies without explaining the need and asking for approval.
- **Data acquisition is a go/no-go dependency.** The implemented provider is InsightSocial. Verify display and temporary retention rights for the deployment scope. Use HTTP + Cheerio only for HTML a source allows us to retrieve and process. Do not bypass login walls, access controls, rate limits, or privacy settings; do not use unauthorized credentials or sessions. Browser rendering is conditional, not the default production strategy.
- Never present fixture/mock data as real results. If required real data is unavailable, report the blocker and discuss a permissible alternative; mark missing data honestly, never invent details. Protect personal data and secrets; no real personal data in test fixtures or logs.

## Implementation and review

- Keep the architecture small: controller → profile service → injected provider/cache → response classification → parsing/normalization → validation. Separate `app.ts` from `server.ts` to allow API integration tests.
- Use strict URL validation/normalization, an exact hostname allowlist, restricted redirects, bounded fetch timeouts, schema validation, and distinguish not found from restricted/source errors. Use a unified typed response contract.
- Inspect existing relevant files before editing. Preserve unrelated work. Prefer readable, straightforward functions over abstractions added for their own sake.
- For each approved phase: explain the intended change, implement the smallest complete solution, test it, and report the actual checks run, limitations, and remaining work. Help the developer understand the key lines and trade-offs; do not claim tests passed unless they actually ran.
- Tests must be deterministic and use stubbed external providers/fixtures, not live LinkedIn or API keys. Minimum checks: install, lint, typecheck, unit and integration tests; use a browser E2E if time permits.
- Record actual AI assistance and real rejected/fixed suggestions in `AI_USAGE.md`. Keep README evidence and limitations accurate. Make small, coherent commits only when asked; do not independently push, merge, deploy, or reveal secrets.
