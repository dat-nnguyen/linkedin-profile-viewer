# LinkedIn Profile Viewer

[![CI](https://github.com/dat-nnguyen/linkedin-profile-viewer/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/dat-nnguyen/linkedin-profile-viewer/actions/workflows/ci.yml)

Paste a LinkedIn profile link to see the person's name, headline, work experience, education, skills, and photo when available. Visitors can use the app without signing in.

## Run locally

Use Node.js 24. Run these commands from the project root.

```sh
npm ci
cp -n .env.example .env
```

Add `INSIGHTSOCIAL_API_KEY` to `.env` to look up real profiles. The key stays on the server. Tests run without it. [Get an API key](https://www.insightsocial.app/docs/quickstart)

Run `npm run dev:server` and `npm run dev:client` in separate terminals. Open the URL printed by Vite.

To run the production build, stop the dev server and run the commands below. Express serves the website and API at `http://localhost:3000`.

```sh
npm run build
npm start
```

## Why I chose InsightSocial

I chose InsightSocial's `/v1/linkedin/profile/all` endpoint because it accepts a full profile URL and returned the fields the app needed in one request during testing. [Endpoint docs](https://www.insightsocial.app/docs/api-reference/linkedin/profile-all)

- **Direct Fetch + Cheerio** would be simple if LinkedIn returned usable HTML. My request failed before there was anything to parse. [LinkedIn terms](https://www.linkedin.com/legal/user-agreement#donts)
- **Headless browser.** Puppeteer can read content added by JavaScript. I tried it on a test page. A real lookup would still need a source that allows automated access, and running a browser adds startup time and uses more memory.

### Limits

- The Free account I tested had 500 monthly credits shared between the API and exports. The form estimates how many new lookups the shared balance can cover using a free price quote. Cached results may still be available when the estimate reaches zero. [InsightSocial credits](https://www.insightsocial.app/docs/credits)
- Some profiles may have missing or outdated details. The app shows what is available and uses initials if the photo cannot load.
- New lookups depend on InsightSocial. The server waits up to 15 seconds for it. Render Free can also take time to start after being idle. [Render Free](https://render.com/docs/free)
- The app sends the link to InsightSocial. Before hosting it publicly or turning on caching, check that your use allows displaying and storing the returned data. [InsightSocial terms](https://www.insightsocial.app/terms)

## How it works

1. React sends the link to Express at `POST /api/profiles/lookup`.
2. Express checks the link and removes tracking parameters. It uses a recent result from Memcached if available. Otherwise it calls InsightSocial.
3. The server converts the response into the fields the page uses, checks them with Zod, and makes sure the result matches the requested profile.

React and Express deploy together at one URL. If InsightSocial changes its response format, the code that reads it can be updated in one place.

### Optional cache

Set `PROFILE_CACHE_ENABLED=true` in `.env` to let the latest result reappear after a reload in the same tab, for up to one hour. To reuse results across requests as well, set `MEMCACHED_SERVER=127.0.0.1:11211`, start Memcached, and restart Express.

```sh
docker run --rm -p 127.0.0.1:11211:11211 memcached:1.6
```

Memcached keeps results for an hour and can lose them on restart. If the cache is unavailable, the server calls InsightSocial.

## Tests

```sh
npm run lint
npm run typecheck
npm run build
npm test
```

The tests cover valid and invalid links, missing profile fields, API errors, and repeated lookups. They use made-up profiles. [GitHub Actions](.github/workflows/ci.yml) runs these checks on pushes and pull requests.

## Deploy on Render

Connect a Render Web Service to `main`. Add `INSIGHTSOCIAL_API_KEY` in the service settings and use `/api/health` for the health check.

- **Node.** Use Node.js 24. Build with `npm ci --include=dev && npm run build` and start with `npm start`.
- **Docker.** To run Memcached with Express in the same service, choose the root `Dockerfile` and set `PROFILE_CACHE_ENABLED=true`. Memcached listens inside the container. This setup was tested locally and still needs to be verified on Render. [Render runtime settings](https://render.com/docs/native-runtimes)

## What I would build with more time

- Build a small headless-browser version with a source that allows automated access. Put its results next to the InsightSocial results for the same approved profiles. Compare the fields, lookup time, and how hard each version is to build and run.
- Add a per-visitor limit so a few visitors cannot use up everyone's credits.
- Add browser tests for a profile lookup, a failed photo, and reloading the page.

See [AI_USAGE.md](AI_USAGE.md) for how I used AI.
