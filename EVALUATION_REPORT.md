# Local evaluation

## Discovery and submission evidence · 14 December 2026

Using the application baseline [fb9cb24](https://github.com/sukrut07/prism---ai-learning-bot/commit/fb9cb24719f3c2b7b8bfe4cd2981aa8b4a6de48e) with the new public descriptions and discovery checks, lint, type checking, the production build, 29 backend tests and 8 frontend tests passed locally. Chrome completed 16 development workflows and 18 compiled workflows, including the same 16. [Reproduction commands](TESTING.md) cover both runs.

The compiled discovery test checks the public structured data, the app’s feature list, the sample’s teaching topics and its connection to the canonical app URL. The three text guides link to feature evidence. The sitemap contains two public URLs. This verifies generated responses locally. It does not establish search visibility or an evaluation score.

The [sample deck](evidence/sample_outputs/graph-algorithms.pptx) came from the account sample export endpoint using a temporary SQLite database. Opening the file with python-pptx confirmed eight slides. The [manifest](submission/evidence_manifest.json) identifies five screenshots, the deck and the feature matrix by SHA-256. The verifier checks 35 rows against the application’s 64 API paths. Two rows are marked for manual review.

## AI study aid layout · 14 December 2026

The [notebook workflow](tests/notebook.spec.ts) checks that all ten tools sit to the right of the editor on desktop. It opens the isolated code tool with the keyboard, switches back to passage search at 390 CSS pixels, verifies the draft and checks for horizontal overflow. The desktop panel and active state were also inspected in both themes.

Lint, type checking, 29 backend tests, 8 frontend tests, the production build and all 16 development browser workflows passed.

## Study tools · 14 December 2026

Lint, type checks, dependency checks, the production build, 29 backend tests and 8 frontend tests passed. Chrome passed 16 development workflows and 18 compiled workflows including those same 16. The [study tools test](tests/studio.spec.ts) creates a four-lesson course, opens the final, verifies the gradient descent result, trains KNN and saves the run. It also checks drawing persistence, lecture notes, a transformed question, an import diagram, practice SQL, a scheduled task, a grade estimate, a private upload on a narrow screen and the browser-selection handoff.

Server tests cover eight model types, course copies and grading, revision conflicts, collaboration permissions, restricted SQL and private files. The study provider tests use fixtures for Gemini responses, YouTube suggestions, GitHub file listings and Hugging Face metadata. SQLite migration `009_studio` was exercised through upgrade, downgrade and upgrade on a disposable copy. The extension service worker was checked with simulated Chrome events. No live provider, installed extension, physical microphone or PostgreSQL verification is claimed.

The build still warns about large lazy-loaded Three.js and Monaco bundles. Test output includes a Starlette test client deprecation and a joblib fallback to logical CPU count in the restricted local environment.

## Notebook membership and timer layout · 14 December 2026

Lint, type checks, the production build, 25 backend tests and 8 frontend tests passed. Chrome passed 15 development workflows and 17 compiled workflows including those 15 scenarios. The [two-account test](tests/sharing.spec.ts) checks the invitation link through registration, opening a shared source, leaving, entering an invalid code, rejoining by code and losing access on removal. Server tests also cover code replacement, repeated joins, disabled links and denied access to personal endpoints. The [timer test](tests/notebook.spec.ts) checks desktop field alignment and history spacing at 390 CSS pixels.

Apple Vision decoded a test QR screenshot to the expected local join URL. Migration 008_sharing passed an upgrade, downgrade and second upgrade on a temporary SQLite copy. Physical phone scanning and PostgreSQL were not tested.

## Notebook picker · 14 December 2026

The [picker test](tests/notebook.spec.ts) creates a private notebook without expanding Manage notebooks, checks search restoration and whitespace validation, then verifies the saved notebook and the create button after reloading at 390 CSS pixels. Dark mode was also checked at desktop and 375-pixel phone widths in Chrome.

Lint, type checks, the build, 24 backend tests and 8 frontend tests passed. Chrome passed 14 development workflows and 16 compiled workflows including the same 14 scenarios.

## Daily planning and productivity · 14 December 2026

Lint, configured TypeScript checks, the production build, 24 backend tests and 8 frontend tests passed. Chrome passed 13 development workflows and 15 compiled workflows including the same 13 scenarios. The [productivity tests](tests/productivity.spec.ts) cover task editing, rescheduling and deletion, badge changes, goal persistence, duplicate visits, chart selection, stopwatch history, dark mode and keyboard use at a 390-pixel viewport. A regression test verifies that selecting a chart bar opens the correct week.

Migration 007_daily was exercised through upgrade, downgrade and upgrade on a temporary SQLite copy. PostgreSQL and physical phones were outside this run. Existing large-bundle and deprecation warnings remain.

## Landing menu · 14 December 2026

Lint, configured type checks, the production build, 22 backend tests and 6 frontend unit tests passed. Chrome passed 11 development workflows and 13 compiled workflows, including the 11 shared scenarios. The [menu tests](tests/menu.spec.ts) cover theme and grid persistence, switching themes from the sample, quick find, Escape dismissal, keyboard navigation and access to local progress at 320 CSS pixels. Additional layout checks sampled widths from 320 to 1,340 CSS pixels. These are desktop Chrome viewport checks. Physical phone and Safari testing remain outstanding.

## Discovery and reliability · 13 December 2026

[Reproduce these checks](TESTING.md) · [Workflow](.github/workflows/verify.yml) · [Implementation limits](FEATURE_REGISTER.md)

| Check | Local result |
| --- | --- |
| Clean npm installation | 460 packages installed, zero known vulnerabilities reported by npm |
| Python dependency compatibility | 43 packages checked with uv, no conflicts |
| Backend tests | 22 passed, including private copy, ownership boundaries, crawler responses, redirects and 404s |
| Frontend unit tests | 6 passed |
| Lint, configured TypeScript checks and production build | Passed |
| Compiled Chrome suite with fresh SQLite migrations | 10 passed, including JavaScript-free previews, sitemap, metadata transitions and offline recall |
| Development Chrome suite | 8 passed on rerun after restarting Vite following dependency installation. These workflows also run against the compiled site |

The first offline test exposed an unavailable /app.html precache route. The route now serves the private shell and the regression test passes. Workbox reported a reduction from 4,124 KiB to 1,601 KiB of precached files after excluding the online editor. This measures cache contents only.

The large lazy bundle and Starlette deprecation warnings remain. Public crawling, hosting, load behaviour, external providers and a Hack2Skill assessment were outside this local run.

### Illustrated documentation and discovery guides

The expanded guides passed the same 22 backend, 6 unit, 8 development browser and 10 compiled browser checks on 13 December 2026. The browser suites overlap. Lint, configured type checks and the production build passed. Tests check that the index and crawler guide link to the extended plain-text document, that all three reference the public sample, and that no unresolved origin placeholders remain.

The README example was checked against the simulation code. Changing the B–C edge from 2 to 6 changed the shortest distance from A to B from 3 to 4. The screenshots show the local public application. A local link check covered repository paths, image files, heading anchors and generated discovery locations. It did not measure external ranking or live indexing.

## Earlier releases

The rerun passed eight backend tests, two frontend unit tests and one browser workflow. Lint, the incremental TypeScript check and the production build passed. The browser workflow covered registration, PDF demo creation, upload, passage citations, slide editing, download, grading, refresh and mobile width. Backend tests reopened native PPTX and DOCX exports and checked conflicting revisions, unauthorized access, invalid files, worker failure, cancellation and capture replay.

Local smoke checks rendered short WAV and MP4 files and extracted text from an image with Tesseract. Hosted APIs, PostgreSQL container startup, distributed load, runner isolation and ML predictive quality were not evaluated. The build reports large lazy-loaded editor and graphics chunks. The backend test client emits a dependency deprecation warning.

The dashboard-notes release passed nine backend tests, two frontend unit tests, two browser workflows, lint, type checks and the production build. Tests checked interrupted-create retries, stale revisions, cross-account access, creating two notes and preserving edited text across reloads.

Unified dashboard verification passed 11 API tests, two unit tests, three Chrome workflows, lint, type checks and the production build. The new coverage includes full-source PDF reading, roadmap creation, repeated default notebook requests, class membership and host-only meeting updates, and timer continuity after refresh. Browser tests verified the saved Meet destination without starting an external meeting.

The feature-panel release passed 11 backend tests, two frontend tests, three browser workflows, lint, type checks and the production build. A Chrome smoke check verified the panel's right-hand position, coloured grid pixels beneath the pointer, and tool selection and panel collapse at mobile width.

Notebook chooser release: the three browser workflows passed with explicit selection at entry and refresh. A separate Chrome check verified initial dashboard gating, desktop and mobile left alignment, parallax, reduced motion, and Escape dismissal when switching notebooks. Backend and unit suites, lint, type checks and production build passed.

Dashboard lab removal passed the backend and frontend unit suites, all three browser workflows, lint, type checking and the production build. Browser coverage checks the feature list for lab and benchmark buttons.

## PRISM 3.0 local verification · 13 December 2026

Before implementation the build, lint and incremental type checks passed. The baseline had 11 backend tests, two Vitest tests and three browser workflows passing.

| Command | Final result |
|---|---|
| `.venv/bin/python -m pytest -q backend/tests` | 19 passed. Starlette emitted a TestClient deprecation warning |
| `npm run test` | 6 passed |
| `npm run e2e` | 6 passed in local Chrome |
| `npm run lint` | Passed |
| `npm run typecheck` | Passed for configured TypeScript files |
| `npm run build` | Passed. Lazy Monaco and Three.js bundles exceed 500 kB. Vite ignored client directives in dependencies |
| `.venv/bin/python -m alembic upgrade head` and `.venv/bin/python -m alembic current` | Existing SQLite reached 006_entry_time |

A fresh temporary SQLite database also reached head and passed a FastAPI TestClient smoke check for the built SPA, health route, account registration and seven-lesson sample. Browser coverage verified the embedded player URL. Both YouTube oEmbed lookups returned metadata. OpenDSA failed TLS validation. Docker was unavailable. PostgreSQL, public hosting, streamed video playback, Gemini, live YouTube search and Judge0 require separate environment verification.
