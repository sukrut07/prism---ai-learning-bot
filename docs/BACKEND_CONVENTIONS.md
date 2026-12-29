# Backend ownership

Register routers in backend/main.py. Require current for account-wide operations and notebook for owner-only routes. Keep viewer reads and self-service membership operations in backend/sharing.py. Check membership on each shared material request and return only the allowed fields. Use one SQLAlchemy transaction per mutation, validate before writing and check the affected row count on optimistic updates. Run migrations on a disposable database before rollout.

The academy module validates content. Demo owns idempotent provisioning. Learning owns assessment, recovery, progress and challenge grading. Dashboard queries authorized books and classroom membership and manages plans and assignments. Artifacts owns mutable drafts, historical snapshots and native exports.

To add a Canvas tool, declare it in backend/canvas.py, constrain arguments with Pydantic, dispatch only through an approved handler and return a validated entry. For a new interactive block, extend the discriminated union in backend/blocks.py and the renderer registry in src/workspace/Blocks.jsx. Test malformed output, missing configuration, partial completion and cross-account isolation. Send programs only to the configured isolated runner.

Provider setup and process commands are in [Deployment](DEPLOYMENT.md).

Keep Launchpad endpoints in `backend/launchpad/routes.py`. The same package contains roadmap generation, evidence checks, résumé assembly and TeX rendering. Keep API tests in `backend/tests`.
