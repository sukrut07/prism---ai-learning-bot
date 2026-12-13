# Local evaluation

The rerun passed eight backend tests, two frontend unit tests and one browser workflow. Lint, the incremental TypeScript check and the production build passed. The browser workflow covered registration, PDF demo creation, upload, passage citations, slide editing, download, grading, refresh and mobile width. Backend tests reopened native PPTX and DOCX exports and checked conflicting revisions, unauthorized access, invalid files, worker failure, cancellation and capture replay.

Local smoke checks rendered short WAV and MP4 files and extracted text from an image with Tesseract. Hosted APIs, PostgreSQL container startup, distributed load, runner isolation and ML predictive quality were not evaluated. The build reports large lazy-loaded editor and graphics chunks. The backend test client emits a dependency deprecation warning.

The dashboard-notes release passed nine backend tests, two frontend unit tests, two browser workflows, lint, type checks and the production build. Tests checked interrupted-create retries, stale revisions, cross-account access, creating two notes and preserving edited text across reloads.
