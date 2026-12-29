# Deployment

## Local and container operation

Follow README.md for the tested local path. Use Python 3.11, the backend requirements and Node 24. Install Tesseract for image OCR, and FFmpeg plus eSpeak NG or macOS speech for narration. Start the API and worker with the same database and provider configuration.

For Compose, copy .env.example to .env, set a random URL-safe POSTGRES_PASSWORD and set FRONTEND_URL to the exact external origin. Run `docker compose up --build`. The web process migrates the database before startup. The worker waits for web health. The default bind is localhost:8000. Put TLS and request-size limits in front of it for remote use, and set COOKIE_SECURE=1. Docker was unavailable in the verification environment.

## Vercel services

Import the repository as a single project with the repository root as its root directory. Keep build settings in [vercel.json](../vercel.json). The Vite service `app` owns the site, including public HTML for `/sample` and the private app shell for React deep links. The FastAPI service `backend` receives `/api` and its descendants with the prefix intact. Keep [Dockerfile.api](../Dockerfile.api) in the deployed commit. Vercel should detect `backend` as a [container](https://vercel.com/docs/functions/runtimes/container). The standard Python build exceeded the 500 MB bundle limit with the scientific libraries installed. The container runs Python 3.12 and Uvicorn on port 80 by default. If the host restricts low ports, set `PORT=8080` in Vercel. Leave project build and output overrides unset.

The browser calls the same origin. Neither service makes HTTP requests to the other. The private `canvas` daemon runs one [worker container](../Dockerfile.worker) in Mumbai (`bom1`) and polls the SQL job table. No service URL bindings are needed. Keep Judge0 external and isolated. See [routing](https://vercel.com/docs/services/routing), [bindings](https://vercel.com/docs/services/bindings) and [daemons](https://vercel.com/docs/daemons).

1. Set a persistent PostgreSQL `DATABASE_URL` for the API and worker. Use a separate database for previews. The server accepts `postgres://`, `postgresql://` and `postgresql+psycopg://` URLs. From a trusted release environment with the appropriate database URL exported, run `.venv/bin/python -m alembic upgrade head` before routing traffic. Both containers reject local SQLite. Without PostgreSQL the worker stops, while the API serves the public sample and returns HTTP 503 for storage requests. A signed-out session check returns HTTP 401.
2. Enable Vercel system environment variables. The build uses `PUBLIC_SITE_URL`, then the production project URL, then the deployment URL for canonical links. Set `PUBLIC_SITE_URL` to the bare HTTPS origin for a custom domain. The API accepts the deployment and branch URLs, plus the production project URL in production. A nonempty `FRONTEND_URL` replaces this list with comma-separated origins. Scope overrides by environment. Hosted preview and production cookies require HTTPS.
3. Configure provider settings in Vercel. Keep secrets out of browser variables and the repository. Canvas needs the same Gemini configuration on the API and worker. Daemons run in production only and consume resources while idle. Preview job submission returns 503. The API image includes Tesseract, FFmpeg and eSpeak NG.
4. Follow the [local test instructions](../TESTING.md#vercel-services). After deployment check `/api/health`, `/sample`, a direct `/local/library` visit, signup and a private notebook reload. In production submit a Canvas job and check worker logs and the final result.

## Public site URL

Set `PUBLIC_SITE_URL` before building to the HTTPS origin that will serve PRISM. Compose reads it from the project environment or .env. For a direct Docker build pass `--build-arg PUBLIC_SITE_URL` with the variable exported. Rebuild after changing domains. Local defaults are http://127.0.0.1:8000 for the built site and http://127.0.0.1:5173 for Vite. Keep `FRONTEND_URL` configured separately for API origin checks.

The [crawler guide](../seo/README.md) lists root resources and release checks. Alternative hosts must route /sample to sample/index.html, private application paths to app.html, and / to index.html. Serve crawler files directly. Return 404 for unknown paths.

## Hosting and provider references

- The Dockerfile provides one web image for the SPA and API and a second process command, `python -m backend.worker`, for jobs. Use the platform secret manager for credentials. [Render FastAPI guide](https://render.com/docs/deploy-fastapi)
- A static frontend deployment needs explicit page rewrites and an explicit same-origin /api proxy to the deployed backend. [Vercel Vite guide](https://vercel.com/docs/frameworks/frontend/vite)
- DATABASE_URL accepts a SQLAlchemy PostgreSQL URL with the psycopg driver. Managed Supabase PostgreSQL is an option. Supabase Auth and Storage are separate future integrations. [Supabase database connections](https://supabase.com/docs/guides/database/connecting-to-postgres)
- Configure GEMINI_API_KEY and GEMINI_MODEL on both API and worker. Choose a model available to your project. [Gemini API](https://ai.google.dev/api/generate-content)
- Configure YOUTUBE_API_KEY with YouTube Data API v3 enabled. [YouTube search](https://developers.google.com/youtube/v3/docs/search/list)
- Configure CODE_RUNNER_URL and, where applicable, CODE_RUNNER_TOKEN for a separate, privately administered, nonprivileged Judge0 CE deployment. It must enforce limits, network isolation and synchronous submissions. [Judge0 API](https://ce.judge0.com/)
- GitHub public contents and Crossref metadata use host-specific read endpoints. [GitHub contents API](https://docs.github.com/en/rest/repos/contents) · [Crossref API](https://www.crossref.org/documentation/retrieve-metadata/rest-api/)
- Google Drive and Calendar OAuth need project registration, consent, encrypted token storage and revocation. These integrations are planned. [Drive authorization](https://developers.google.com/workspace/drive/api/guides/api-specific-auth) · [Calendar authorization](https://developers.google.com/workspace/calendar/api/auth)

The local worker uses SQL leases, so Redis credentials are unnecessary for this implementation. Embedding, object-storage and OAuth environment variables have no active consumers. No public deployment has been provisioned.

## Upgrade to 3.0

Back up the database and run `python -m alembic upgrade head` before starting web and worker processes. Verify `013_preferred_name` with `python -m alembic current`. Include backend/templates in the deployed image. Check /api/health, /sample and /workspace, then register a test user and open the Academy. The sample requires no external API keys. YouTube playback uses the viewer’s network. Configure live providers separately using the variables above.

## Release evidence

The [submission record](../submission/submission.json) leaves the hosted address unset until a deployment has been checked. Localhost and the CI example domain are development settings. Before recording a public address, test the landing page and sample signed out, verify that generated links point to the release origin, and check a private route in a fresh session. Follow the [discovery checks](../seo/README.md) and record the deployed commit, migration revision and provider availability separately.

## Career practice

The API reads the root `.env` on startup. Existing process variables take precedence. Create a key in the [Groq console](https://console.groq.com/keys). Set `GROQ_API_KEY` and optionally `GROQ_MODEL` (default `openai/gpt-oss-20b`), then restart the API. The [Groq Chat Completions API](https://console.groq.com/docs/api-reference) receives the question, up to three previous exchanges and, when enabled, up to ten study excerpts of 750 characters each plus labels. Preview runs locally on the API. Browser dictation may use a separate speech provider. Check [model pricing](https://console.groq.com/docs/models) before enabling chat. Keep provider keys out of Vite variables.

Configure the isolated Judge0 server above to grade labs. Without it, learners can still write drafts and answer interview questions. For external reviewers use an HTTPS deployment. Treat verification URLs as bearer links and redact the `/api/career/verify/` path suffix from access logs. Revocation prevents future lookups. Copies already downloaded remain available.

## Ryze Hacks evaluation environment

For a local walkthrough, follow [Run locally](../README.md#run-locally). The public graph preview and diagnostic are at /sample. Use a fresh test account at /workspace to save results. No provider is required for the sample repository, diagnostic, interview rubric, reading generator or ProjectForge fallback. For live repository imports allow server HTTPS egress to api.github.com. GitHub's anonymous quota applies. No token or clone is required.

For a hosted evaluation, set the public origin before building, secure the cookie, run the migration to `011_pathways` and serve the web and API on the same HTTPS host. Keep Vite development ports private. Configure managed secrets, request quotas and provider spend limits before opening registration. Restrict database access because it contains notebook excerpts and the latest repository snapshot. Test both link creation and revocation from a second browser. Check the public sample and offline recall after every build. An external deployment is not part of the local test evidence.

## Firebase and demos

Enable Email/Password in the Firebase console under Authentication → Sign-in method. Set FIREBASE_API_KEY to the Firebase Web API key and FIREBASE_PROJECT_ID to the matching project ID in the server environment. Restart FastAPI. Keep these settings out of frontend build variables. The [Firebase Authentication REST API](https://firebase.google.com/docs/reference/rest/auth) receives email/password over HTTPS from the server, and Google Auth [verifies the returned ID token](https://firebase.google.com/docs/auth/admin/verify-id-tokens) before PRISM issues its own cookie. Only use HTTPS for deployed sign-in. Avoid outbound HTTP debug logging and redact query strings.

Firebase users receive a separate pseudonymous PRISM identity derived from project and subject. Existing username accounts are independent. Password reset, multi-factor flows and automatic revocation of existing PRISM sessions after a Firebase account change are outside this integration. The PRISM session lasts up to seven days. Signing out ends it.

Set PRISM_DEMOS=0 to turn off instant accounts. Each demo visit creates an independent database record. Signing out or session expiry ends access and disables the demo résumé. Records remain in storage. Use a disposable database for judging and plan retention and rate limits before public operation.

## Phone verification

For public use, serve PRISM over HTTPS. Leave RESUME_PUBLIC_URL empty when the displayed origin is the public site. Otherwise set it to the trusted public origin serving the same verification endpoint and database. Treat QR images and verification URLs as bearer links. Redact those paths from proxy logs. Revoke links before redistributing sensitive changes.

For a trusted Wi-Fi demo on macOS, start the reader and regular API from the project root in separate terminals. Check that en0 is the intended private interface. The phone must be on the same network and able to reach port 8777. The reader exposes only the token-based GET route. Use test records on a trusted network because this local example uses plain HTTP.

```sh
.venv/bin/python -m uvicorn backend.phone:app --host "$(ipconfig getifaddr en0)" --port 8777 --no-access-log
```

```sh
RESUME_PUBLIC_URL="http://$(ipconfig getifaddr en0):8777" .venv/bin/python -m uvicorn backend.main:app --host 127.0.0.1 --port 8765 --no-access-log
```

Use the phone’s ordinary camera to open the résumé directly. Browser camera access inside the scanner requires HTTPS or localhost and permission. Photo decoding happens locally with jsQR. If the LAN address changes, restart both processes and regenerate the QR image. Stop the reader after the demo.
