# AI usage

I used ChatGPT to compare ways to get LinkedIn profile data and to understand the code as I built it. I used Codex to review my work and help write tests and code.

I wrote the first URL validator, Express setup, profile schema, and parts of the code that reads the provider response. Codex helped split the lookup into smaller parts, finish the provider connection, build the React view, and set up caching, tests, GitHub Actions, and Docker.

Codex added the lookup count shown on the form using a free price quote from InsightSocial. It also added a separate error message for low credits and tests using made-up balances.

## What I changed after using AI

- The first plan included a database and login. I dropped both because the app takes a link and shows a profile without creating an account or saving a history.
- The first URL check kept the trailing slash. I checked the redirect in the terminal and saw that LinkedIn removed it. The check and its test were updated.
- The first version expected skills as a list of strings. The provider returned a list of objects with a `skill` field. The mapper and test data were updated to match that response.
