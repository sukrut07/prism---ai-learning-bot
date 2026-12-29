# Database

Run `python -m alembic upgrade head` from the repository root with DATABASE_URL set. Revision 001_workspace defines users, sessions, notebooks and entries. Revision 002_jobs adds durable job state and leases. Both migrations were applied to the local SQLite database. PostgreSQL deployment testing is pending.

Account passwords are Argon2 hashes. Only session-token digests are stored. Notebooks have an owner. Entries store typed JSON payloads and an integer revision. Artifact history, sources, recall sets, questions and attempts all reference their notebook. Capture grants store a token digest and expiry. Jobs include a notebook-scoped idempotency key, attempt count, lease, result and status.

Revision 003_dashboard_notes adds account-owned titles, text and revision counters for dashboard notes.

Revision 004_classrooms adds owner-managed PRISM classrooms and a membership table with unique classroom/user pairs. Meeting links are available to classroom members. Notebook and note ownership are independent of classroom membership.

Revision 005_learning adds study_state with a cascading notebook key, JSON data, optimistic revision and millisecond update time. Existing books start at revision zero. It also adds nullable book and tags fields to dashboard_notes and an assignments table with cascading classroom ownership. The notes API checks notebook ownership before linking. Revision 006_entry_time widens PostgreSQL entries.created to BIGINT for epoch milliseconds. SQLite already supports this range. Avoid downgrading timestamp width while millisecond values are present.

## Daily activity

Revision `007_daily` adds `users.focus_goal` in minutes with a default of 50. The composite primary key of `study_visits` is the account ID and local calendar date. Deleting a user cascades to visits. No earlier sign-in dates are inferred. Downgrading drops the visit history and goal column.

Notebook tasks in `study_state` gain `completedAt` in Unix seconds on completion. Reopening a task removes that timestamp. Old completed tasks retain their status without an invented completion date.

## Notebook membership

Revision `008_sharing` adds `notebook_invites` with a unique 12-character code per enabled notebook and `notebook_members` with a composite notebook and user key. Deleting a notebook removes its invite and memberships. Disabling or replacing the code keeps existing memberships. Removing a member also retires the invite. Downgrading drops both tables.

## Study tools

Revision `009_studio` adds `studio_data`, keyed by notebook ID and kind with JSON content and a revision number. Notebook deletion cascades. The board uses revision checks to reject concurrent overwrites. Custom course keys are kept outside the learner-facing state and copied with the course. A private attachment has a separate file key, metadata and base64 data. Files and board contents are excluded from course copies and the shared materials endpoint. Downgrading removes all these records and prevents grading of custom reading courses. Back up first.

Lecture notes, practice sets, experiments and semester records use the existing learning state under saved keys prefixed with `studio-`. Resetting sample progress preserves those entries and clears the sample final.

Revision `010_career` adds the optional bearer link `users.resume_token` and an account-owned `skill_attempts` table. Each completed grading run stores a skill identifier, pass flag and Unix timestamp. The first pass supplies the public date. The table holds no program text, test cases or chat history. Account deletion cascades to attempts. A downgrade removes all career evidence and links.

Revision `011_pathways` adds `pathways(owner, revision, data)`. The account ID is the primary key with cascading deletion. JSON stores the target role, latest check per topic and level, latest interview rubric, current project, latest repository snapshot including private defense keys, and the optional public evidence flag. Read it only through owner-scoped queries or the explicit public projection. Raw interview and résumé text is discarded. Repository source is retained until replacement or account deletion. Downgrading removes the pathway. Notebook and runner evidence remain in their own tables.

## Classroom lectures

Revision [012_lectures](../backend/migrations/versions/012_lectures.py) adds class_lectures indexed by room and class_progress keyed by room and user. Deleting a room cascades to both tables. The server stores keyed questions in the lecture row and returns prompts and choices separately. Progress JSON includes per-lecture playback timing, passed parts, UTC activity dates and the latest written response per assignment. A revision check prevents concurrent saves from silently replacing another submission. Camera frames and face estimates stay outside this schema.

## Launchpad

Revision `014_launch` adds launch_shares with a cascading owner primary key, unique opaque token, optional Unix expiry and an approved JSON snapshot. Revision `015_coding` adds coding_intervals keyed by owner and start second with an end second and subject. Both migrations are additive. Downgrading drops public snapshots and coding intervals. Existing pathways retain their private drafts, history and versioned documents.
