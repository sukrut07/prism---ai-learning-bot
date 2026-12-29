# Local evaluation

## Release candidate · 30 December 2026

All 65 backend tests passed, including the successful request check for 119 documented operations across 110 paths. Both public course previews worked with storage disabled. Browser checks passed in development (39) and against the compiled site with a disposable database (41). Lint, type checking, 10 frontend tests, the build, Python dependency checks and npm audit passed.

The local server passed all 17 signed-out release checks. Live synthetic requests passed for GitHub, Hugging Face, Crossref and Groq using local configuration. Gemini, YouTube, Judge0 and Firebase were not exercised live. Test fixtures do not establish live provider or production worker availability.

## Career placards and menu · 29 December 2026

The [career tour test](tests/roadmap.spec.ts) checks seven cards, role-specific project text, builder destinations, reduced motion and narrow screens. The [menu test](tests/shortcuts.spec.ts) checks number alignment and opens both builders across reloads. All 38 development and 40 production browser checks passed, along with lint, type checking, the build, 10 frontend tests, 63 backend tests and 118 API operations.

## Fixed left workspace menu · 29 December 2026

The [menu scenario](tests/shortcuts.spec.ts) checked left alignment, fixed positioning during dashboard scrolling, study timer navigation, mobile dismissal and keyboard focus restoration. All 37 development and 39 production browser scenarios passed. Lint, type checking, the production build, 10 frontend tests, 63 backend tests and 118 API operations passed.

## Notebook dashboards · 29 December 2026

The two-notebook scenario confirmed independent milestones and reopening a saved timeline through Recent creations after reload. A mobile check opened Four days of machine learning in Machine Learning Fundamentals. All 39 production browser scenarios passed. Of 37 development scenarios, 36 passed on the first run and one passed after a signup rate limit cleared. The dashboard scenario also passed after the final mobile styling update.

Lint, type checking, the production build, 10 frontend tests and 63 backend tests passed. Route coverage recorded 118 successful operations.

## Repository organization · 29 December 2026

After grouping landing, recall and Launchpad files by feature, lint, type checking and the production build passed. All 10 frontend tests and 63 backend tests passed. Route coverage recorded successful responses for all 118 API operations. Playwright passed 36 development checks and 38 production-build checks, including offline recall in the built app.

## Interactive career map and generative roadmap · 29 December 2026

[The walkthrough](src/landing/career-map/CareerMap.jsx) displays the 60 held-out predictions from a fixed-seed synthetic experiment. Local Qwen 2.5 3B suggested a random forest with 20 trees and noise 0.1. PRISM trained on 180 examples and got 59 of 60 correct on the remaining samples. The chart is a reproducible example, not a learner outcome or a measure of job readiness. The [regression test](backend/tests/test_roadmap.py) compares the chart's prediction and label pairs with the training pipeline.

A live Chrome check went from the hero to a machine learning goal, generated five sessions locally, accepted and saved the plan, and opened the suggested experiment in the notebook playground. Running it reported 0.9833 held-out accuracy. No external generative service was involved.

Backend pytest and route coverage passed 63 tests with 118 of 118 operations exercised. Lint, type checking, all ten frontend tests and the build passed. The full development and compiled runs passed 35 and 37 checks respectively, with the same new reload assertion failing to locate a populated text area in both. The accessibility snapshots showed the saved value. After changing the test selector to the accessible textbox role, both last-failed runs passed, including the model launch. All 36 development and 38 compiled cases passed across the runs.

## Launchpad · 29 December 2026

### Delivery inventory

- New API and rendering modules are `backend/launchpad/routes.py`, `backend/launchpad/evidence.py`, `backend/launchpad/resume.py` and `backend/launchpad/tex.py`. New Alembic revisions are `backend/migrations/versions/014_launch.py` and `015_coding.py`.
- New dashboard files are `src/features/launchpad/Launchpad.jsx`, `launchModel.js`, `CodingTime.jsx` and `launchpad.css`.
- Added `backend/tests/test_launchpad.py`, `src/features/launchpad/launchpad.test.js` and `tests/launchpad.spec.ts`. Updated `tests/resume.spec.ts` and `tests/sidebar.spec.ts` for the additional navigation entry.
- Extended `backend/main.py`, `db.py`, `career.py`, `skills.py`, `pathway.py` and `passport.py` to reuse cookie authentication, notebook ownership, Skill DNA, CodeLab, ProjectForge, Code Defense, pathway revisions and QR checks.
- Updated `src/features/dashboard/DashboardPage.jsx`, `Career.jsx`, `src/workspace/navigation.js`, `ResumeQR.jsx`, `ToolHelp.jsx`, `scripts/local_tutor.py`, `.env.example`, README, TESTING, FEATURE_REGISTER, API_DOCUMENTATION, DATABASE_SCHEMA, ARCHITECTURE and this report. Earlier local tutor and benchmark changes remain in the checkout.

### Verification and limits

The final runs of `.venv/bin/python -m pytest -q backend/tests` and `PRISM_LOCAL_TEX=1 .venv/bin/python -m pytest -q -p backend.tests.route_coverage backend/tests` each passed 61 tests. Coverage recorded successful responses for 116 of 116 operations. Starlette emitted its existing TestClient deprecation warning. `npm run lint`, `npm run typecheck`, `npm test` (10 tests), `npm run build`, `npm run e2e` (35 tests) and `npm run e2e:built -- --output=/tmp/prism-final-built` (37 tests) passed. Browser counts overlap. After extending the QR test to decode the image in a signed-out browser, type checking and both targeted Playwright runs passed again. `.venv/bin/python scripts/verify_submission.py` and `git diff --check` passed.

The SQLite migration check upgraded an empty temporary database to 015_coding, downgraded to 013_preferred_name and returned to head. The dedicated local API uses prism-local.sqlite. Hosted databases and deployment were untouched.

The [backend workflow](backend/tests/test_launchpad.py) used a real temporary account, Python Academy lesson, server grading, simulated runner responses and a fixture for the external GitHub review. It tested duplicate submissions, private repository details, version ownership, snapshot approval, stale writes, expiry, demo isolation and revocation. The mobile [browser workflow](tests/launchpad.spec.ts) downloaded PDF, TeX and ZIP, opened the public snapshot from a second browser context and confirmed 404 after revocation. All eight sections fit a 360-pixel viewport in a separate browser check.

Live checks used local Qwen 2.5 3B for job coaching and project prompts on synthetic inputs. The macOS sandbox compiled all three typeface options with a QR. Text extraction confirmed a literal percent sign, ampersand and underscore in the API-generated PDF. The unit suite also forced a compiler failure and downloaded all three fallback formats.

Seven reviewed subject banks support adaptive objective questions. Other subjects can accumulate lesson and quiz evidence but do not automatically acquire a reviewed bank. Job matching uses a bounded keyword dictionary. Company plans use entered information and do not query employer systems. Applications and interview dates stay in PRISM. AI suggestions are advisory and challenges permit another review without affecting scores. Project assessment measures repository navigation, not authorship. Editing the template means changing approved layout parameters and sections. Arbitrary TeX uploads are unsupported. Legacy focus data cannot establish foreground attention. Pending coding intervals sync on reconnect or reopening CodeLab, and require browser storage.

## Local academic tutor · 29 December 2026

The [terminal benchmark](scripts/benchmark_ai.py) repeated five short questions three times on this Mac. Qwen2.5 0.5B scored 6/15 with 44 ms median and 93 ms p95 wall time. Qwen2.5 3B scored 15/15 with 87 ms median and 155 ms p95. Both completed without request errors. The larger model returned x = 5 instead of 5, giving 12/15 exact matches. A separate ungraded BFS explanation ran at 155.6 and 37.0 tokens/s respectively. Warm-up is excluded. Browser tests ran concurrently. These repeated prompts measure a small sample and do not establish general accuracy.

Chrome displayed a live 3B response in the signed-in tutor. An unsupported citation prompted a change to the no-source instructions. The repeated API request returned a sentence without a citation. Backend tests passed (56), as did lint, type checking, nine frontend tests, the build, 33 development and 35 compiled browser tests. The additional local-to-Groq switching test passed separately in both environments. The browser suites used provider fixtures for switching.

## Workspace session checks · 18 December 2026

The compiled [sign-in test](tests/auth.spec.ts) opened a protected page without a session, reached sign-in without any failed HTTP requests, registered a test account, signed out, received a 401 on an incorrect password and returned to the requested planner after correcting it. A reload retained the session. The backend checks covered revoked cookies and identical errors for unknown users and incorrect passwords. All 52 backend tests passed and the coverage run exercised 103 of 103 operations. Lint, type checking, nine frontend tests and the production build passed. The final browser runs passed all 33 development tests and 35 compiled tests. Development used isolated ports and a disposable database. The login test runs separately from the late signup tests to avoid a burst of registrations under the existing rate limit.

## Production database recovery · 18 December 2026

Runtime logs identified a missing production DATABASE_URL. The new Neon production database started empty. Alembic upgraded it to 013_preferred_name with 19 tables. A local FastAPI process using the production pool returned 200 for health and 401 for a signed-out session. The worker could read the job table.

In a separate production-mode test with no PostgreSQL URL, the public graph returned 200, the signed-out session returned 401 and health returned 503. All 51 backend tests passed, including the missing-storage regression. The coverage run exercised all 102 API operations.

After redeployment, production health returned 200 with database access, the graph preview returned 200 and both /api/me and /api/notebooks returned 401 without a session. Chrome redirected /workspace to /login and rendered seven graph nodes on /sample. Provider flags were unset. No production accounts or generation jobs were created. Local lint, types, unit tests, build, 32 development browser tests and 34 compiled browser tests passed.

## Vercel API container · 18 December 2026

The hosted Python build failed at 635.25 MB against a 500 MB limit. Vercel CLI 69.4.0 detected the revised backend as a container and the configuration passed schema validation. With the local FastAPI substitution, the landing page, sample, recall library and API health returned 200. Backend source and template requests returned 403. Signup, private notebook reload and second-account denial passed.

Python 3.12 ran Alembic against disposable PostgreSQL. Health, private demo copy, ownership checks and an empty worker poll passed. With no database, preview health returned 503 and production startup failed as intended. Docker was unavailable. The [CI image check](.github/workflows/verify.yml) and hosted deployment remain unverified.

All 50 backend tests passed on Python 3.11 and 3.12. The coverage run exercised 102 of 102 HTTP operations. Lint, typecheck, nine frontend tests, build, 32 development and 34 compiled browser tests passed.

## Earlier Vercel services check · 18 December 2026

Vercel CLI 69.4.0 detected Vite and FastAPI. The isolated [local launcher](scripts/vercel-dev.mjs) served the landing page, sample, local library, signup and a private notebook in Chrome. An unauthenticated second context received 401. Backend source and template requests returned 403. The Vercel schema check passed. A build with synthetic Vercel hostnames used the production origin in the sitemap.

All 50 backend tests, nine frontend tests, 32 development browser tests and 34 compiled browser tests passed, along with lint, types and build. The worker polled an isolated SQLite queue and the worker fixture passed. Docker was unavailable and the CLI skips daemons. No hosted deployment, production PostgreSQL migration or live daemon was tested.

## Groq live check · 18 December 2026

The previous model returned HTTP 404 for the configured account. Groq returned both text and structured JSON using `openai/gpt-oss-20b`. The [provider check](scripts/check_providers.py) received HTTP 200 from the tutor with synthetic input. All 49 backend tests passed, including the unavailable-model regression. Gemini, YouTube, Judge0 and Firebase were skipped in the live run.

## Endpoint checks · 18 December 2026

All 48 backend tests passed. The [operation audit](backend/tests/route_coverage.py) recorded at least one 2xx response for all 102 documented method and path pairs across 94 paths. These include simulated provider responses. The [live probes](scripts/check_providers.py) returned HTTP 200 for GitHub tree listing, GitHub file import, Hugging Face dataset search and Crossref papers. Groq, Gemini, YouTube, Firebase and Judge0 were unconfigured. The Canvas worker used fixtures. No live cloud chat, Firebase sign-in, remote grading or live Canvas generation was verified.

Nine frontend unit tests, lint, type checking, production build, all 32 development browser tests and all 34 compiled browser tests passed, including the [local notebook tutor](tests/tutor-local.spec.ts).

## Signup details · 18 December 2026

The [mobile signup test](tests/signup.spec.ts) checks required fields, password mismatch, review and switching back to login. The [identity tests](backend/tests/test_identity.py) cover invalid profiles, persistence, dashboard goals, returning users and Firebase isolation. Firebase tests used simulated responses. A temporary SQLite database reached revision `013_preferred_name` before the local development migration. The form fit five emulated widths from 320 to 1470 px.

All 43 backend tests, nine frontend tests, 31 development browser tests and 33 compiled browser tests passed. Lint, type checking and the production build passed.

## Local note library · 18 December 2026

The [library test](tests/library.spec.ts) passed in development and in the compiled app at 390 px. It checks invalid notes, saving, reloading, term search, keyboard previews and clearing an empty search. The [offline check](tests/discovery.spec.ts) opened the compiled editor without a network connection. A separate Chrome check used a 90-character title and long unbroken notes at nine widths from 320 to 1470 px. The document stayed within the viewport and the library showed one recalled concept after practice. These checks used browser emulation.

All 42 backend tests, nine frontend tests, 30 development browser tests and 32 compiled browser tests passed. Lint, type checking and the production build passed.

## Workflow and quick access · 17 December 2026

The [landing checks](tests/shortcuts.spec.ts) passed in both builds. The [new panel](docs/images/study-guide.png) stays below the first screen at seven sizes. Chrome verified the three steps, three metrics, menu dismissal, focus return and practice navigation at 320 px. A separate compiled check opened all five shortcuts, including the sign-in redirect for the private planner. Layout checks used emulation.

The development run passed 28 of 29 tests and the compiled run passed 30 of 31. The development sharing test timed out waiting for the invite QR and the compiled planner test timed out clicking Today. Both passed unchanged on targeted reruns. All four discovery checks, 42 backend tests, nine focused backend checks, nine frontend tests, lint, type checking, production build and submission verification passed.

## Full-screen optics cover · 17 December 2026

The [landing test](tests/shortcuts.spec.ts) checks seven viewport sizes from 320 × 568 to 1920 × 1080, including landscape. At [1470 × 797](docs/images/optics-cover.png) the next section began at y = 797. Chrome touch emulation also confirmed the divider link in dark mode on iPhone 13, Pixel 5 and iPad Mini profiles. Physical devices were not tested.

All 28 development and 30 compiled browser tests passed, including preview, private copy and offline recall. Development used isolated ports 5185 and 8785. The separate four discovery checks, 42 backend tests, nine focused backend checks, nine frontend tests, lint, type checking, production build and submission verifier passed. Existing bundle size and Starlette deprecation warnings remain.

## Classroom checkpoints and study navigation · 17 December 2026

Chrome passed 27 development tests on isolated ports 5185 and 8785 and 29 compiled tests against migrated temporary SQLite. The first development run lost the open player during a metadata edit. The entire suite passed on rerun with the app files unchanged. The separate four-test discovery run also passed. These suites overlap.

- [Classroom browser test](tests/lectures.spec.ts) used a local WebM and a synthetic blank camera stream. It covered teacher publication, speed and seek protection, a ten-second quiz reset, grading, submission, completion counts and cleared flags. Physical webcam accuracy, actual gaze and third-party media availability remain unverified.
- [API checks](backend/tests/test_lectures.py) covered two segments, reset timing, private answers, peer isolation and teacher access. All 42 backend tests and the nine-test focused subset passed. Starlette emitted a test client deprecation warning.
- [Navigation checks](tests/shortcuts.spec.ts) exercised folder selection, timer rendering, mobile dismissal, recall controls and optional setup. The [390 px login capture](docs/images/login-mobile.png) had no horizontal page overflow. The [tour](docs/images/study-tour.png) and [menu](docs/images/study-menu.png) were captured with reduced motion.
- Lint, TypeScript, nine frontend tests, the build and submission checks passed. npm audit reported zero vulnerabilities. Large bundle warnings remain. Browser suites used disabled or simulated providers.

## Magic Bento · 17 December 2026

The [browser test](tests/bento.spec.ts) opens Smart Start with the keyboard, searches for a demo notebook, pins it, filters the shelf and opens the notebook in dark mode at 390 px with reduced motion. Captures from a temporary database show the [Study desk spotlight](docs/images/bento-desk.png), [notebook covers](docs/images/bento-library.png) and [mobile Options menu](docs/images/bento-mobile.png). Chrome reported no horizontal page overflow on the library at 320, 390, 768, 920 or 1120 px. Mobile checks used viewport emulation.

All 23 development and 25 compiled Playwright tests passed against isolated databases. The separate discovery run passed all four checks. Lint, type checking, nine frontend tests, 41 backend tests, the nine-test backend subset and the production build passed. The build still warns about large bundles and pytest reports a Starlette deprecation warning.

## Guided workspace and phone résumé · 17 December 2026

The earlier [dashboard screenshot](docs/images/insight-full.png) and [phone layout](docs/images/insight-phone.png) use a synthetic Leo demo account. See the [identity tests](backend/tests/test_identity.py), [QR round trip](tests/resume.spec.ts) and [sidebar interaction checks](tests/sidebar.spec.ts).

- FastAPI passed 41 tests with one Starlette test client deprecation warning. The focused suite passed nine checks. Firebase registration, sign-in, incorrect issuer rejection and isolation used fixtures for the exchange and verification. No live Firebase project was configured.
- Lint, TypeScript, nine frontend tests and the production build passed. npm audit reported zero vulnerabilities. The editor and 3D chunks still trigger size warnings.
- Chrome passed 22 development workflows on an isolated Vite and API pair, and 24 compiled workflows. The four compiled discovery checks passed separately. The development rerun waited for the mobile drawer to mount before measuring timer controls and added a mobile tooltip assertion.
- Chrome read a generated QR image in a separate signed-out context, opened the opt-in record at 390 px and confirmed revocation. A second check used the LAN reader from the same machine. The demo showed 3h 15m of synthetic focus sessions. The record returned 200 before revocation and 404 after. Account, notebook and API documentation routes returned 404 on the reader. The demo was signed out afterward. Physical phone connectivity and live camera capture remain untested.

## Workspace navigation · 17 December 2026

The [current Study Desk](docs/images/workspace-sidebar.png) uses one left sidebar for 20 workspace views, 25 notebook features and ten AI tool shortcuts. The [sidebar test](tests/sidebar.spec.ts) checks the destination count, filtering, keyboard selection, saved notebook context, reload, browser history and the mobile drawer. The [notebook test](tests/notebook.spec.ts) checks that AI tools are on the left and the draft survives switching between text and code. The [productivity tests](tests/productivity.spec.ts) follow the new paths from charts and heatmap to planner and verify badge selection.

The development suite passed 21 Chrome tests using separate Vite and API ports to leave the running workspace untouched. A concurrent repeat run had hit the registration rate limit, so the final suite ran on its own test database without extra registration traffic. The production build passed 23 Chrome tests, including the public sample, private notebook, cross-account sharing and revocation, and offline recall. The four compiled discovery checks also passed separately. Lint, TypeScript, nine frontend tests, 39 backend tests and the focused nine backend checks passed. The backend still reports a Starlette test client deprecation warning. Vite reports large chunks for the editor and 3D scene. The browser tests use isolated databases and provider fixtures.

A separate layout check opened the 20 workspace views at 390, 920 and 1366 pixels with no page-level horizontal overflow observed. This check covers initial rendering. It does not establish accessibility compliance or live provider quality. The earlier demo recording and reports below show the previous navigation.

## Ryze Hacks 2026 · 17 December 2026

| Check | Local result |
|---|---|
| FastAPI tests | 39 passed, one Starlette TestClient deprecation warning |
| Lint, TypeScript, Vite production build | Passed |
| Frontend tests | 9 passed |
| Development Chrome | 20 passed |
| Compiled Chrome | 22 passed, including the same 20 |
| Focused compiler, board, playground and provider checks | 9 passed, included in backend count |
| Compiled discovery | 4 passed, included in browser count |

The latest run covers keyboard operation of queue and stack recovery, the transfer question, trial reset, prerequisite order and cited local search, including foreign notebook denial. The npm audit reported zero vulnerabilities. The [walkthrough](evidence/PRISM-Ryze.mp4) used a disposable account and local providers disabled on the compiled app. FFmpeg decoded the complete 104.641-second file. FFprobe identified 1280 × 720 H.264, AAC and embedded captions. [Separate captions](evidence/PRISM-Ryze.srt) are available for hosting.

[Browser tests](tests/pathway.spec.ts) checked anonymous diagnostic rerouting, saved grade after refresh, dark mode, repository analysis and defense, a report, project milestones, dated tasks, 390px layout and a generated lesson. The [API checks](backend/tests/test_pathway.py) cover optimistic revisions, cross-account isolation, hidden defense keys, selective publishing, server grading, local fallbacks and static analysis without executing a submitted program. SQLite revision 011 was upgraded, downgraded and upgraded on a disposable database before upgrading the local application.

The [Skill DNA](evidence/ryze-skill-dna.png), [sample repository review](evidence/ryze-review.png) and [interview report](evidence/ryze-report.png) captures are from the development browser run with a test learner. The sample is inspected by the actual static analyzer. GitHub transport, Groq and Judge0 use fixtures for automated checks. Live quota, model quality, speech, PostgreSQL and external hosting were not verified. The existing submission deck and CI link describe the earlier baseline. The new rows are local working-tree evidence.


## Groq provider change · 17 December 2026

The tutor now uses Groq Chat Completions. Provider fixtures covered the authorization header, model override, history, study context, diagram JSON, truncated and empty responses, and missing credentials. A live Groq request requires a configured key and was not attempted.

## Context-aware tutor · 17 December 2026

Lint, type checking, the production build, 32 backend tests and 9 frontend tests passed. Chrome passed 18 development and 20 compiled workflows with 18 in common. The separate discovery suite and submission checks also passed.

The tutor tests used a private Graph Algorithms notebook, notes, a syllabus upload and a learning check. They verified scope filtering, a separate account's denied access, mode instructions, exam length validation and malformed graph rejection. At 390 px the browser previewed real local excerpts, selected a 10-mark exam, drew a simulated mind map, opened its reference and cleared chat on context change. Provider fixtures verify request and rendering behavior. Live model accuracy, citation quality, speech playback and microphone capture remain unverified.

## Career practice · 17 December 2026

Lint, type checking, 31 backend tests, 9 frontend tests and the production build passed. Chrome passed 17 development workflows and 19 compiled workflows, including the same 17. The standalone compiled discovery checks and submission verifier also passed.

Local checks covered account isolation, revoking a public résumé, incorrect submissions, an unavailable runner and a passing submission. A simulated tutor endpoint exercised follow-up context, missing credentials and malformed output. A runner fixture checked that only accepted submissions with the expected output earn credit. An independent local comparison checked 100 generated batches per exercise. Neither external service was contacted for live grading or chat.

The mobile browser check opened Monaco at 390 px, answered an interview question and confirmed that an anonymous reviewer lost access after revocation. The development server denied direct access to the Python case definitions. The SQLite migration reached `010_career` on a disposable database, rolled back to `009_studio` and upgraded again. PostgreSQL remains untested.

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

## Classroom checkpoint boundaries

[The classroom test](backend/tests/test_lectures.py) exercises a 125-second lesson with a controlled clock, private answer handling, invalid jumps, retries, duplicate credit, missed deadlines, nonmember denial, the host view and peer isolation. The targeted test passed locally.

The [two-account browser journey](tests/lectures.spec.ts) passed against the production build using an original three-second blue WebM fixture and a synthetic blank camera stream. Chrome loaded the local detector, reset a quiz after loss of presence, rejected player speed and seek changes, and showed the teacher both overdue flags clearing. This checks the missing-face path, not detection accuracy on real people.

The three landing menu checks and the [workspace folder journey](tests/shortcuts.spec.ts) passed in compiled Chrome, including keyboard dismissal and focus restoration.

The illustrated landing page was inspected at 1440 px. The browser reported no horizontal page overflow at 1024, 960, 768, 390 and 320 px.
