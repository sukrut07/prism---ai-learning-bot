# Architecture

React Router separates the public landing page, offline local recall and notebook routes. The notebook ID in the URL scopes the source desk, tutor, creation tools, lab and assessment activity. Vite proxies API calls during development. In a container, FastAPI serves the compiled SPA and API under one origin.

FastAPI validates inputs with Pydantic. SQLAlchemy stores notebook ownership and entries. Alembic versions the database. The default local backend is SQLite. Compose configures PostgreSQL. The database-backed worker executes Smart Canvas plans, retains cancellation state and publishes status through server-sent events. Each successful plan commits its outputs and completion together.

External provider requests originate on the server. Judge0 runs outside the application. The optics scene and Monaco editor load on demand. The PWA caches static assets and the local recall client keeps an IndexedDB backup.
