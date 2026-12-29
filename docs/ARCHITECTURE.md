# Architecture

React Router separates the public landing page, offline local recall and notebook routes. The notebook ID in the URL scopes the source desk, tutor, creation tools, lab and assessment activity. Vite proxies API calls during development. In a container, FastAPI serves the compiled SPA and API under one origin.

FastAPI validates inputs with Pydantic. SQLAlchemy stores notebook ownership and entries. Alembic versions the database. The default local backend is SQLite. Compose configures PostgreSQL. The database-backed worker executes Smart Canvas plans, retains cancellation state and publishes status through server-sent events. Each successful plan commits its outputs and completion together.

External provider requests originate on the server. Judge0 runs outside the application. The optics scene and Monaco editor load on demand. The PWA caches static assets and the local recall client keeps an IndexedDB backup.

## PRISM 3.0

The authenticated shell owns a TanStack Query client. The dashboard fetches summaries, and the notebook page requests its entries and revisioned learning state separately. A learning transition updates the learning query and invalidates account metrics. Artifact and source mutations refresh the notebook entries. React Flow and Dagre load with the Academy. Monaco loads with programming tools.

The backend validates versioned JSON curricula and persists sanitized lesson snapshots with per-book progress. Sample creation uses a deterministic account/template key and a single transaction. The original two-page source remains available. Copies remap source IDs and omit prior attempts. The dashboard aggregates authorized records and omits sample evidence from personal statistics.

See [frontend ownership](FRONTEND_CONVENTIONS.md), [backend ownership](BACKEND_CONVENTIONS.md) and [learning paths](LEARNING_PATH_SCHEMA.md).

## From objective to feedback

```mermaid
flowchart TD
    A[Learning objective] --> B{Compiler input}
    B --> C[Authored template]
    B --> D[Reading extracts]
    B --> E[Optional Gemini draft]
    E --> F[Validate lessons and questions]
    D --> F
    C --> G[Personal notebook]
    F --> G
    G --> H[Lesson and independent check]
    H --> I[Server compares answer]
    I --> J[Revisioned learning history]
    J --> K[Next exercise or prerequisite]
    K --> H
```

[Course compilation](../backend/compiler.py) creates the notebook, lesson sources, slides and schedule in one database transaction. Custom question keys live separately from the lesson snapshot. [Learning updates](../backend/learning.py) check the notebook revision before saving. A stale edit returns a conflict so the client can refresh. Copying a course preserves its questions and grading keys while starting a separate history.

## Operational boundaries

[Board access](../backend/board.py) checks owner or current membership plus the open-board flag. Board revisions are separate from learning revisions. The whiteboard polls for changes. Smart Canvas uses a worker and event stream for longer requests. A runner outage affects code execution independently of local graph playback.

For larger deployments, measure import size, parsing time, notebook payload size, worker queue age and concurrent board conflicts. The current interface paginates entries after loading the notebook. Large private files also increase database and backup size. Before scaling, test server-side pagination, constrained document workers, separate file storage and shared rate limits against a representative workload.

## Ryze Hacks learning loop

The React dashboard loads the career profile and a separate account pathway through TanStack Query. A single FastAPI policy in [skills.py](../backend/skills.py) computes coverage and the next check. No model can write a passing grade. The diagram follows one signed-in learner.

```mermaid
flowchart LR
  A[Diagnostic or interview] --> B[Prerequisite and gap policy]
  B --> C[Study plan and dated tasks]
  C --> D[Academy or source notebook]
  D --> E[Topic checks and CodeLab]
  E --> F[Server grading and isolated runner]
  F --> B
  F --> G[Skill DNA]
  H[Repository snapshot] --> I[Open-book Code Defense]
  I --> B
  G --> J[Opt-in passport]
  I --> J
  B --> K[ProjectForge]
  K --> C
```

[Pathway routes](../backend/pathway.py) read only the session owner's plan. Each edit includes a revision. SQL updates compare the owner and revision, and return a conflict on a stale write. A scheduled plan creates its notebook, dated tasks, roadmap and revision in one transaction. Schedules are snapshots. Later planner edits and ProjectForge checkboxes remain independent. Project reflection and AI replies carry no verified credit.

[Repository review](../backend/intelligence.py) accepts public GitHub names and uses a fixed API origin. It reads a tree and bounded blobs by SHA. Python AST traversal and JS/TS import matching do not execute code. Only Judge0 receives executable lab submissions. The review stores its own server-side answer expectations. The browser receives prompts and per-item outcomes. A replacement review supersedes the previous defense. The sample uses the same analysis code.

[The tutor](../backend/tutor.py) retrieves owner-scoped excerpts on request. Groq handles chat and opt-in project or course drafts. Drafts pass Pydantic validation before storage. Existing Gemini tools have separate credentials. The studio reuses the course compiler and places grading keys in private studio data. The anonymous diagnostic recomputes from at most 50 answers and never reads or writes account state.

## Launchpad

The existing dashboard lazy-loads [Launchpad](../src/features/launchpad/Launchpad.jsx) under the account query key. [Private profile changes](../backend/launchpad/routes.py), assessment sessions, assessment history and up to 30 structured résumé versions use the existing revisioned pathway JSON. Updates compare the owner and revision. Stale writes return 409. Reading a profile does not create a public link.

[Evidence aggregation](../backend/launchpad/evidence.py) joins owned study states, quiz records, runner attempts, logged intervals and versioned pathway results. Archived and sample notebooks and the sample repository are excluded. Demo identities remain separate, carry a banner and cannot publish. Historical checks without timestamps retain their outcomes. No dates are invented. Subject inference prefers explicit learning tracks, then a single recognized title keyword, then the course title. These associations are educational approximations.

Knowledge contributes up to 35 points, applied work 30, project checks 20 and retention 15. Edit WEIGHTS in the evidence module to change these defaults. Check levels use their latest outcome. Exercises count once per identifier. Delayed correct or incorrect checks at least 24 hours after a prior pass contribute to retention. An incorrect latest check or one over 90 days old prompts review. Missing categories add no points. Time, attendance, user-entered project descriptions and coaching feedback confer no points. A repository defense measures file and import recall only, so project credit is confined to repository comprehension. Role coverage counts subjects with current positive evidence. It is neither a credential nor an estimate of hiring chances.

The coding timer is opt-in. It records intervals on the current CodeLab track, stops counting on backgrounding or blur and stops after one minute without activity. The client retains only account-scoped pending interval timestamps and subject labels for up to 30 days. It retries on connectivity and CodeLab entry. The API rejects another account's batch. Legacy focus records remain learner-reported estimates. The report uses UTC and merges intervals before summing. Overlapping time is allocated to the first interval in start order. No camera, biometric data, program text or key content enters the timer.

[Document rendering](../backend/launchpad/resume.py) separates plain section data from a replaceable single-column template. Students choose font, margin, visibility and order. Only approved commands are emitted. The optional [macOS renderer](../backend/launchpad/tex.py) runs XeLaTeX with shell escape off and a separate XDV conversion under a default-deny sandbox, with private working storage, no network, minimal environment, two concurrent compilations and per-step CPU, time, descriptor and file limits. Successful small PDFs are stored with the version. On other hosts, missing compiler, overload or failure, ReportLab produces a text PDF and source and ZIP remain available. The fallback has limited font coverage. Use XeLaTeX and appropriate fonts for additional scripts.

A public snapshot includes only selected profile fields, projects, assessment summaries and an optional whole résumé. Preview returns a fingerprint of this projection. Publishing recomputes it, checks the revision and approval, and replaces the frozen snapshot transactionally. The random bearer link remains stable for updates while active. Deleting or expiring it blocks both HTML and PDF. New publication after revocation issues a new link. Existing career links use their original contract and receive no new fields. Public pages disable indexing and caching.
