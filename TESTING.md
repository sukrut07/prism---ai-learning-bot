# Testing

Run from the repository root after installing the frontend and backend dependencies.

```sh
.venv/bin/python -m pytest -q backend/tests
npm run lint
npm run typecheck
npm test
npm run build
npm run e2e
npm run e2e:built
```

Both browser runs use installed Chrome on macOS or Linux. The compiled suite includes the same workflows as the development suite. Count shared checks once when comparing coverage.

`npm run e2e:built` starts its own FastAPI instance on port 8791, runs Alembic on temporary SQLite and disables live providers. It checks canonical links, structured data with JavaScript off, crawler output, navigation to private pages, missing pages and offline recall. Run it after building with the same `PUBLIC_SITE_URL`. The [CI workflow](.github/workflows/verify.yml) uses a reserved test origin and checks dependencies, lint, types, unit tests, API tests and this compiled suite.

`npm run e2e` expects the Vite frontend at 127.0.0.1:5173 and the API at 127.0.0.1:8765. Run it against a development or test database. The browser test creates a unique account and notebook. Pytest uses temporary databases. Provider fixtures validate success and failure handling independently of live accounts.

The Academy browser suite exercises the public preview, login, lesson navigation, embedded video URL, simulation, practice, Monaco, slide download, recovery, mobile refresh, keyboard palette, calendar replanning and local recall. The backend suite verifies native slide contents, user isolation, stale revisions, provider fixtures, seed idempotence and manifest validation. Run both suites after editing [curriculum content](docs/CONTENT_AUTHORING.md).

## Vercel services

Install the frontend and backend dependencies and migrate a development database first. With Node 24, Python 3.12 available to uv and Vercel CLI 69.4.0 on PATH, run `node scripts/vercel-dev.mjs` from the checkout. Alternatively use `npm exec --yes --package=vercel@69.4.0 -- node scripts/vercel-dev.mjs`. Open http://127.0.0.1:3097. The launcher runs `vercel dev --local` in a temporary directory with the repository routing configuration. It substitutes the local FastAPI runtime for the hosted API container and points both services at the checkout. This checks routing only. This avoids CLI static file lookup serving raw JSX and backend files ahead of the service routers. Avoid running the bare local CLI from the checkout. The launcher defaults to the local prism.sqlite database. Export DATABASE_URL for another development database and use that same database for the worker.

Check that `/src/main.jsx` is JavaScript, `/backend/main.py` and `/backend/templates/graphs.json` are denied, and `/api/health` returns JSON. Test signup and reload a notebook. Vercel dev skips daemons. Run `.venv/bin/python -m backend.worker` separately for local jobs. To check the API image, run `docker build -f Dockerfile.api -t prism-api .` and `docker run --rm -p 127.0.0.1:8090:80 -e VERCEL_ENV=preview prism-api`. Without a database, expect HTTP 503 with a PostgreSQL message at `/api/health`. Repeat with `-e DATABASE_URL` pointing to a migrated test PostgreSQL database reachable from the container and expect HTTP 200. For worker testing use `docker build -f Dockerfile.worker -t prism-canvas .` and run it with the same development PostgreSQL URL and provider variables as the API.

## API operation and provider checks

Run `.venv/bin/python -m pytest -q -p backend.tests.route_coverage backend/tests` for a full backend run that fails if any documented method and path lacks a successful response. This counts HTTP operations, including those exercised with fixtures. A successful response for one request does not cover every payload, permission or external dependency.

Run `.venv/bin/python -m scripts.check_providers` to exercise public GitHub, Hugging Face and Crossref calls with synthetic data in temporary SQLite. Add `--configured` to send short sample requests to configured Groq, Gemini, YouTube and Judge0 services. This may use provider quota. The script reports skipped services separately and exits nonzero on failed probes. A skip does not verify the service. Firebase requires a separate sign-in. The script loads environment settings in a new process. Restart FastAPI and the Canvas worker after editing their environment.

## Check documentation and submission evidence

After installing the backend dependencies, run `.venv/bin/python scripts/verify_submission.py` from the project root. The checker validates evidence hashes, the eight-slide archive, unique feature IDs, source paths, test names, endpoint paths against the FastAPI schema and local Markdown links. It checks the presence of named tests. Use the commands above to execute them. External URLs and anchor targets need separate review.

To repeat the course and access checks, run `.venv/bin/python -m pytest -q backend/tests/test_workspace.py -k "compile or board or playground or provider"`. For the public site build, run `PRISM_E2E_BUILT=1 npx playwright test tests/discovery.spec.ts` after building. The discovery checks compare the canonical origin, rendered schema and public guides with the two expected sitemap entries.

## Ryze Hacks evidence

Use a disposable development database for the dashboard journey. To create new captures separately, run `PRISM_CAPTURE=1 npx playwright test tests/pathway.spec.ts`. This intentionally replaces the three local Ryze PNGs. Review the new captures and update their hashes in the evidence manifest if accepting them. Normal test runs leave the reviewed captures alone.

## Classroom regression checks

Run `.venv/bin/python -m pytest -q backend/tests/test_lectures.py` for a simulated 125-second recording, server timing, multiple attempts, answer privacy, teacher access and a second student. The test advances a controlled clock and requires two questions.

After building, run `PRISM_E2E_BUILT=1 npx playwright test tests/lectures.spec.ts tests/shortcuts.spec.ts`. The classroom test uses separate teacher and student sessions, a local WebM fixture and a blank canvas stream. It checks seek and speed restrictions, a quiz reset, submission visibility and teacher totals. The shortcut tests cover the menu, mobile keyboard dismissal, timer, recall deck and login setup. Keep the development source tree unchanged during browser runs because a Vite reload can close an active lesson.

For a physical camera check, use localhost or HTTPS, choose Enable focus camera and grant permission. Check that a brief absence clears on return and that a continuous absence resets only the active part. Repeat on a quiz with an answer selected. Stop the camera and check the browser capture indicator. Deny permission on a fresh session and confirm the lecture remains usable.

## Local tutor and terminal benchmark

With Ollama running on loopback, install the model once with `ollama pull qwen2.5:3b`. Run `npm run api:local` and `npm run dev -- --host 127.0.0.1` in separate terminals. The API migrates a dedicated prism-local.sqlite and disables Groq, Gemini, Firebase sign-in, YouTube and the code runner. Sign in at http://127.0.0.1:5173, open Groq tutor and choose Ask local AI. Set PRISM_OLLAMA_MODEL to select a different installed model. On the regular API this variable enables the local option alongside configured Groq.

Run `npm run bench:ai` for three rounds or `npm run bench:ai -- --model qwen2.5:0.5b --runs 5` for a comparison. Only Ollama needs to be running. Each round repeats five synthetic prompts at temperature zero. Exact matching ignores case, surrounding whitespace and a final period. Correctness also accepts an explicit x = prefix for algebra. The timer includes the local model check and HTTP requests. Warm-up and a longer, unscored tutor response are timed separately. Decode speed uses Ollama generation counts and durations. Short answers give noisy speeds. Request failures cause a nonzero exit. Incorrect answers remain visible for comparison.

## Launchpad checks

Use a disposable database. Run `.venv/bin/python -m pytest -q backend/tests/test_launchpad.py` for account boundaries, focus overlap, grading, runner and public repository fixtures, consent, expiry, revocation, QR and export checks. Run `npx playwright test tests/launchpad.spec.ts` with the two development servers. For a local MacTeX check set PRISM_LOCAL_TEX=1 and RESUME_PUBLIC_URL to a trusted PRISM origin. Save a version and confirm its renderer reads XeLaTeX. A text PDF label means the fallback ran. A loopback QR is for this computer only.

Regular API settings include CODE_RUNNER_URL and CODE_RUNNER_TOKEN for the isolated runner, PRISM_OLLAMA_MODEL for local feedback, optional GROQ_API_KEY and GROQ_MODEL for selected cloud feedback, and PRISM_DEMOS=1 for disposable demonstrations. No secrets belong in browser variables. GitHub review reads only public repositories.

## Career walkthrough

Run `.venv/bin/python -m pytest -q backend/tests/test_roadmap.py` for the local provider contract, ownership, malformed settings and held-out chart predictions. Run `npx playwright test tests/roadmap.spec.ts tests/launchpad.spec.ts` to check the landing-role selector, scroll transitions, reduced motion, mobile width, manual roadmap persistence and experiment launch.

To repeat the live check, use the local tutor launcher above. Select Build my roadmap, choose Machine Learning Engineer, enter a learning goal and generate with local AI. Review the suggested sessions, replace the draft, save, open the experiment and run it. The public example uses 20 trees at noise 0.1. Fresh AI suggestions can differ.

## Release checks

Run `.venv/bin/python -m scripts.check_release https://prism-ai-learning-bot-znvc.vercel.app` after deployment. The script performs signed-out GET requests only. It checks page and API response types, database readiness, public Academy previews, signed-out access boundaries and unknown API routes. Append `--require groq --require runner` to fail a release that requires those settings. Configuration flags cannot confirm provider quotas, worker operation or credential validity.

The GitHub verification workflow uses `backend.tests.route_coverage` to require a successful test response for every documented method and path.
