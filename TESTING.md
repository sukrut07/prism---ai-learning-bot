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
