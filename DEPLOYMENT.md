# Deployment

## Local and container operation

Follow README.md for the tested local path. Use Python 3.11, the backend requirements and Node 24. Install Tesseract for image OCR, and FFmpeg plus eSpeak NG or macOS speech for narration. Start the API and worker with the same database and provider configuration.

For Compose, copy .env.example to .env, set a random URL-safe POSTGRES_PASSWORD and set FRONTEND_URL to the exact external origin. Run `docker compose up --build`. The web process migrates the database before startup. The worker waits for web health. The default bind is localhost:8000. Put TLS and request-size limits in front of it for remote use, and set COOKIE_SECURE=1. Docker was unavailable in the verification environment.

## Public site URL

Set `PUBLIC_SITE_URL` before building to the HTTPS origin that will serve PRISM. Compose reads it from the project environment or .env. For a direct Docker build pass `--build-arg PUBLIC_SITE_URL` with the variable exported. Rebuild after changing domains. Local defaults are http://127.0.0.1:8000 for the built site and http://127.0.0.1:5173 for Vite. Keep `FRONTEND_URL` configured separately for API origin checks.

The [crawler guide](seo/README.md) lists root resources and release checks. Alternative hosts must route /sample to sample/index.html, private application paths to app.html, and / to index.html. Serve crawler files directly. Return 404 for unknown paths.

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

Back up the database and run `python -m alembic upgrade head` before starting web and worker processes. Verify `009_studio` with `python -m alembic current`. Include backend/templates in the deployed image. Check /api/health, /sample and /workspace, then register a test user and open the Academy. The sample requires no external API keys. YouTube playback uses the viewer’s network. Configure live providers separately using the variables above.

## Release evidence

The [submission record](submission/submission.json) leaves the hosted address unset until a deployment has been checked. Localhost and the CI example domain are development settings. Before recording a public address, test the landing page and sample signed out, verify that generated links point to the release origin, and check a private route in a fresh session. Follow the [discovery checks](seo/README.md) and record the deployed commit, migration revision and provider availability separately.
