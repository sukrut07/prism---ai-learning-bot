# Local evaluation

The rerun passed eight backend tests, two frontend unit tests and one browser workflow. Lint, the incremental TypeScript check and the production build passed. The browser workflow covered registration, PDF demo creation, upload, passage citations, slide editing, download, grading, refresh and mobile width. Backend tests reopened native PPTX and DOCX exports and checked conflicting revisions, unauthorized access, invalid files, worker failure, cancellation and capture replay.

Local smoke checks rendered short WAV and MP4 files and extracted text from an image with Tesseract. Hosted APIs, PostgreSQL container startup, distributed load, runner isolation and ML predictive quality were not evaluated. The build reports large lazy-loaded editor and graphics chunks. The backend test client emits a dependency deprecation warning.

The dashboard-notes release passed nine backend tests, two frontend unit tests, two browser workflows, lint, type checks and the production build. Tests checked interrupted-create retries, stale revisions, cross-account access, creating two notes and preserving edited text across reloads.

Unified dashboard verification passed 11 API tests, two unit tests, three Chrome workflows, lint, type checks and the production build. The new coverage includes full-source PDF reading, roadmap creation, repeated default notebook requests, class membership and host-only meeting updates, and timer continuity after refresh. Browser tests verified the saved Meet destination without starting an external meeting.

The feature-panel release passed 11 backend tests, two frontend tests, three browser workflows, lint, type checks and the production build. A Chrome smoke check verified the panel's right-hand position, coloured grid pixels beneath the pointer, and tool selection and panel collapse at mobile width.

Notebook chooser release: the three browser workflows passed with explicit selection at entry and refresh. A separate Chrome check verified initial dashboard gating, desktop and mobile left alignment, parallax, reduced motion, and Escape dismissal when switching notebooks. Backend and unit suites, lint, type checks and production build passed.

Dashboard lab removal passed the backend and frontend unit suites, all three browser workflows, lint, type checking and the production build. Browser coverage checks the feature list for lab and benchmark buttons.
