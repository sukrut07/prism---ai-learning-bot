# Architecture

React Router separates the public landing page, offline local recall and notebook routes. The notebook ID in the URL scopes the source desk, tutor, creation tools, lab and assessment activity. Vite proxies API calls during development. In a container, FastAPI serves the compiled SPA and API under one origin.

FastAPI validates inputs with Pydantic. SQLAlchemy stores notebook ownership and entries. Alembic versions the database. The default local backend is SQLite. Compose configures PostgreSQL. The database-backed worker executes Smart Canvas plans, retains cancellation state and publishes status through server-sent events. Each successful plan commits its outputs and completion together.

External provider requests originate on the server. Judge0 runs outside the application. The optics scene and Monaco editor load on demand. The PWA caches static assets and the local recall client keeps an IndexedDB backup.

## PRISM 3.0

The authenticated shell owns a TanStack Query client. The dashboard fetches summaries, and the notebook page requests its entries and revisioned learning state separately. A learning transition updates the learning query and invalidates account metrics. Artifact and source mutations refresh the notebook entries. React Flow and Dagre load with the Academy. Monaco loads with programming tools.

The backend validates versioned JSON curricula and persists sanitized lesson snapshots with per-book progress. Sample creation uses a deterministic account/template key and a single transaction. The original two-page source remains available. Copies remap source IDs and omit prior attempts. The dashboard aggregates authorized records and omits sample evidence from personal statistics.

See [frontend ownership](docs/FRONTEND_CONVENTIONS.md), [backend ownership](docs/BACKEND_CONVENTIONS.md) and [learning paths](docs/LEARNING_PATH_SCHEMA.md).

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

[Course compilation](backend/compiler.py) creates the notebook, lesson sources, slides and schedule in one database transaction. Custom question keys live separately from the lesson snapshot. [Learning updates](backend/learning.py) check the notebook revision before saving. A stale edit returns a conflict so the client can refresh. Copying a course preserves its questions and grading keys while starting a separate history.

## Operational boundaries

[Board access](backend/board.py) checks owner or current membership plus the open-board flag. Board revisions are separate from learning revisions. The whiteboard polls for changes. Smart Canvas uses a worker and event stream for longer requests. A runner outage affects code execution independently of local graph playback.

For larger deployments, measure import size, parsing time, notebook payload size, worker queue age and concurrent board conflicts. The current interface paginates entries after loading the notebook. Large private files also increase database and backup size. Before scaling, test server-side pagination, constrained document workers, separate file storage and shared rate limits against a representative workload.

## Ryze Hacks learning loop

The React dashboard loads the career profile and a separate account pathway through TanStack Query. A single FastAPI policy in [skills.py](backend/skills.py) computes coverage and the next check. No model can write a passing grade. The diagram follows one signed-in learner.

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

[Pathway routes](backend/pathway.py) read only the session owner's plan. Each edit includes a revision. SQL updates compare the owner and revision, and return a conflict on a stale write. A scheduled plan creates its notebook, dated tasks, roadmap and revision in one transaction. Schedules are snapshots. Later planner edits and ProjectForge checkboxes remain independent. Project reflection and AI replies carry no verified credit.

[Repository review](backend/intelligence.py) accepts public GitHub names and uses a fixed API origin. It reads a tree and bounded blobs by SHA. Python AST traversal and JS/TS import matching do not execute code. Only Judge0 receives executable lab submissions. The review stores its own server-side answer expectations. The browser receives prompts and per-item outcomes. A replacement review supersedes the previous defense. The sample uses the same analysis code.

[The tutor](backend/tutor.py) retrieves owner-scoped excerpts on request. Groq handles chat and opt-in project or course drafts. Drafts pass Pydantic validation before storage. Existing Gemini tools have separate credentials. The studio reuses the course compiler and places grading keys in private studio data. The anonymous diagnostic recomputes from at most 50 answers and never reads or writes account state.
