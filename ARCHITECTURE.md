# Architecture

React Router separates the public landing page, offline local recall and notebook routes. The notebook ID in the URL scopes the source desk, tutor, creation tools, lab and assessment activity. Vite proxies API calls during development. In a container, FastAPI serves the compiled SPA and API under one origin.

FastAPI validates inputs with Pydantic. SQLAlchemy stores notebook ownership and entries. Alembic versions the database. The default local backend is SQLite. Compose configures PostgreSQL. The database-backed worker executes Smart Canvas plans, retains cancellation state and publishes status through server-sent events. Each successful plan commits its outputs and completion together.

External provider requests originate on the server. Judge0 runs outside the application. The optics scene and Monaco editor load on demand. The PWA caches static assets and the local recall client keeps an IndexedDB backup.

## PRISM 3.0

The authenticated shell owns a TanStack Query client. The dashboard fetches summaries, and the notebook page requests its entries and revisioned learning state separately. A learning transition updates the learning query and invalidates account metrics. Artifact and source mutations refresh the notebook entries. React Flow and Dagre load with the Academy. Monaco loads with programming tools.

The backend validates versioned JSON curricula and persists sanitized lesson snapshots with per-book progress. Sample creation uses a deterministic account/template key and a single transaction. The original two-page source remains available. Copies remap source IDs and omit prior attempts. The dashboard aggregates authorized records and omits sample evidence from personal statistics.

See [frontend ownership](docs/FRONTEND_CONVENTIONS.md), [backend ownership](docs/BACKEND_CONVENTIONS.md) and [learning paths](docs/LEARNING_PATH_SCHEMA.md).
