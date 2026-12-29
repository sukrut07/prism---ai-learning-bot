# API

Run the API and open [/docs](http://127.0.0.1:8765/docs) for interactive request and response schemas. Authentication uses a cookie scoped to /api.

New accounts require a `profile` object with a trimmed `preferred_name` of 1–60 characters and an integer `focus_goal` of 5–480 minutes. Send it alongside `name` and `password` to `POST /api/register`, or alongside `email`, `password` and `action: "register"` to `POST /api/auth/firebase`. Password confirmation stays in the browser. Existing accounts sign in with credentials alone. If Firebase login returns 428 for a verified identity without a PRISM account, repeat the login with the profile. Run `.venv/bin/python -m alembic upgrade head` before starting the updated API.

| Operation | Endpoint |
|---|---|
| Check workspace session | GET /api/session |
| Require a signed-in account | GET /api/me |
| Register, sign in or sign out | POST /api/register, /api/login, /api/logout |
| List or create notebooks | GET or POST /api/notebooks |
| Load or delete a private notebook | GET or DELETE /api/notebooks/{book} |
| Upload a multipart source | POST /api/notebooks/{book}/sources |
| Import a legacy recall set | POST /api/notebooks/{book}/import |
| Run an explicit academic tool | POST /api/notebooks/{book}/tools |
| Generate a Smart Canvas job | POST /api/notebooks/{book}/jobs |
| Subscribe or cancel | GET .../jobs/{key}/events, DELETE .../jobs/{key} |
| Create, edit or export | POST .../artifacts, PUT .../artifacts/{key}, GET .../artifacts/{key}/export |
| Practice and submit an answer | POST .../practice, POST .../practice/{key} |

`GET /api/session` returns HTTP 200 with JSON `null` for an absent, revoked or expired cookie. A valid cookie returns the same `name` and `preferred_name` as `GET /api/me`. Both responses prohibit caching. The protected `/api/me` endpoint still returns 401 without a valid session. A rejected username and password combination returns 401 without identifying which field failed.

Updates to editable artifacts require the loaded revision. A stale edit returns 409. Missing provider credentials return 503. Invalid documents and inputs return a validation error.

## Readiness and local tutoring

`GET /api/health` checks database access to account profile columns. A database error returns 503. The `configured` flags indicate the presence of server settings for Groq, Gemini, YouTube, Firebase and the isolated runner. They do not establish provider availability, credentials, remaining quota or worker status.

`POST /api/notebooks/{book}/tools` accepts `{"tool":"tutor","prompt":"Dijkstra","local":true,"grounded":true}`. This stores a reading with matching sentences and source references. Set `grounded` to false for Academy readings. Local readings stay out of Gemini conversation history. Generated tutoring still requires Gemini. Invalid requests return field locations and messages without the raw input.

## Study Desk routes

All paths below use /api. Only the template previews are public in this group.

| Method and path | Contract |
|---|---|
| GET /dashboard?offset=0 | Owned books, metrics, weekly events, queue, resources, class updates, worker alerts and eight recent creations |
| GET /search?q=term | Search titles and tags using two to 100 characters |
| GET /notebooks/templates/graphs or /notebooks/templates/ml | Public lessons and question prompts |
| POST /notebooks/demo?template=graphs | Idempotent account sample. Use ml for the secondary course |
| POST /notebooks/{book}/duplicate | Fresh copy with remapped material IDs |
| GET or PATCH /notebooks/{book}/learning | Read state or submit an action with its revision. The next state includes a new revision. Stale actions return 409 |
| POST /plans | Topic, goal, days, minutes, prior knowledge, resource and language preferences, optional ai flag |
| POST /notebooks/{book}/replan | Updated goal and learning revision. Completed days are retained |
| GET /notebooks/{book}/videos | Topic, language, level, duration and optional page token |
| POST /notebooks/{book}/challenge | Concept, language and code. Returns aggregate test feedback |
| POST /notebooks/{book}/artifacts/{key}/copy | Copy the current saved draft |
| POST /classrooms/{room}/assignments | Host submits title, ISO due date and material |
| POST /classrooms/{room}/lectures | Host publishes an HTTPS URL, title, due date, seconds and one keyed question for every started 120 seconds |
| GET /classrooms/{room}/board | Owner receives per-member submissions, counts and overdue flags. Students receive their own records and a room ranking. Neither receives correct choices. |
| POST /classrooms/{room}/lectures/{key}/progress | Student submits zero-based part and action. Use start, watch with position in seconds, restart, or answer with a zero-based choice. A 409 indicates a stale part, invalid timing or premature answer. |
| POST /classrooms/{room}/assignments/{key}/submit | Student saves or replaces a nonblank answer of up to 4,000 characters |
| GET /notes or PUT /notes/{id} | Account-owned notes with optional notebook, tags and revision |

Learning actions are enumerated by backend.learning.Action. For an independent check send action check, the current revision, concept ID and integer answer. The server selects the question and records evidence. Reset is restricted to samples.

## Study Desk activity

Authenticated requests use the browser’s IANA time zone in `X-Time-Zone`. The server uses UTC when the zone is missing or unknown. Registration, login and authenticated session checks record at most one visit per account and local date.

- `GET /api/dashboard` returns `activity` with `today`, `goal` in minutes, `streak` (current and best), visit dates, personal tasks and a sparse `days` map covering today and the previous 90 days. Daily fields are `reviews`, `attempts`, `sessions`, `seconds` and `completed`. Missing days have zero counts.
- `PUT /api/dashboard/goal` accepts and returns `{"minutes": 50}`. Values must be integers from 5 through 480.
- `PATCH /api/notebooks/{book}/learning` requires the current notebook learning revision. For `task`, send the ISO due date as `key`, the title as `value` and `Study`, `Assignment` or `Exam` as `tab`. For `edit-task`, use the task ID as `key` and supply the date in `due`. The `done` action toggles completion and `delete-task` removes the task, each by ID in `key`.

## Notebook membership

All paths below are relative to `/api/notebooks` and require a signed-in session. The QR encodes `/workspace#join=CODE`. The user confirms the join before the browser sends the code to the API.

| Request | Access and effect |
| --- | --- |
| GET /{book}/members | Owner reads the current code and member roster. |
| POST /{book}/invite | Owner generates or replaces the code. |
| DELETE /{book}/invite | Owner disables joins without removing members. |
| POST /join | Supply `{"code":"XXXX-XXXX-XXXX"}`. Case, spaces and hyphens are ignored. Joining twice keeps one membership. |
| GET /{book}/shared | Members read the notebook title, owner name and text of shared materials. |
| DELETE /{book}/membership | Leave as the current member. |
| DELETE /{book}/members/{person} | Owner removes a viewer and disables the code in the same transaction. |

The notebook list marks joined books with `shared: true` and the owner name. The dashboard returns these separately in `sharedBooks`. Personal notebook, learning, upload and editing endpoints still require ownership.

## Study tools

Signed-in users can POST to `/api/compile` with a topic, days (1–120), level, optional material, and separate boolean flags `ai` and `playlist`. The response contains the new notebook ID. Both provider flags default to false. The remaining paths are relative to `/api/notebooks/{book}` and require notebook ownership except for board participation.

| Request | Purpose |
| --- | --- |
| POST /extract | Preview supported document text without adding a shared source. |
| POST /final | Submit the current learning revision and one whole-number answer per lesson. Returns passed lesson IDs and total. |
| GET /board | Retrieve the revision, marks, sharing state and challenge. Members need an open board. |
| PATCH /board | Send revision and change. Members can draw and undo their own marks on an open board. Owners can also share, close or clear it. A conflicting revision returns 409. |
| POST /board/read | Send a base64 PNG snapshot to Gemini for transcription and feedback. |
| POST /mentor | Request a supported mode and prompt. Council requires at least two distinct supported roles. |
| POST /scene | Request a validated simulation name, task and controls. Unsupported topics return 422. |
| POST /train | Supply model, size (2–20) and noise (0–0.6). Returns metric, score and plot points. |
| POST /sql | Run a restricted SELECT against temporary scores data. |
| GET /repository?repo=owner/name | List up to 250 supported public paths. Import individual sources with POST /github. |
| GET /datasets?q=topic | Search public Hugging Face dataset metadata. |
| GET or POST /vault | List file metadata or upload a multipart file and category. Each file is limited to 5 MB. |
| GET or DELETE /vault/{key} | Download or remove a private file. Only file keys are accepted. |

## Trace a course through the API

With a signed-in session, POST `/api/compile` using `{"topic":"Machine learning from scratch","days":30,"level":"Beginner"}`. The response supplies the new notebook ID. Read `/api/notebooks/{book}/learning` for the path and revision. Use the returned revision for a learning update. On a 409 response, fetch the latest state before deciding whether to repeat the edit. Fetch the notebook itself to inspect the generated source and slide entries.

The running application publishes its schema at [OpenAPI JSON](http://127.0.0.1:8765/openapi.json). The [evidence verifier](../scripts/verify_submission.py) checks referenced paths against this schema. A matching path alone does not verify permissions, payload semantics or provider behaviour.

## Learning copilot

All career requests except verification require a session. The server derives the learner from the cookie.

| Operation | Endpoint |
|---|---|
| Skills, totals per exercise, availability and current link token | GET /api/career |
| Signed-in local reading search with the same request and scopes as preview. General searches Academy readings. Returns answer and up to three sources, or an empty list when unmatched. | POST /api/career/tutor/reading |
| Academic question and up to six prior messages | POST /api/career/tutor |
| Grade code in the isolated runner | POST /api/career/grade/{skill} |
| Practice a zero-based answer choice | POST /api/career/interview/{skill}?choice=0 |
| Create or rotate a link, or revoke it with false | POST /api/career/share?enabled=true |
| Read a live printable résumé | GET /api/career/verify/{token} |

The verification page returns 404 for invalid or revoked tokens. Keep the complete URL private except when intentionally sharing it.

### Study context

`POST /api/career/tutor/preview` accepts the same request as `POST /api/career/tutor` and returns the ranked excerpts locally. Set `scope` to `general` (default), `workspace` or an owned notebook ID. A foreign notebook returns 404. The authenticated career profile lists only notebooks the learner owns. The API selects current excerpts again at send time.

Use a [teaching mode](../FEATURE_REGISTER.md#context-aware-academic-tutor) in `mode`, with optional `marks` (2, 5 or 10), `diagram` (flowchart, mind map or architecture) and `track` (python or computer-science). The response includes `answer`, optional numbered `sources` in display order, and validated `nodes` and `edges` for diagrams. Edges use zero-based node indices.

## Adaptive pathways

The base path is `/api/pathway`. GET on the base returns current evidence, questions, report, project, review and revision. POST requests that edit the pathway include that revision. After HTTP 409 reload the current state before retrying. The API never accepts a client-supplied score or owner.

| POST suffix | Inputs and effect |
|---|---|
| /demo | Public, stateless replay of up to 50 skill, level and choice triples |
| /answer | Skill, level and zero-based choice. Saves the outcome |
| /role | One of the returned role names. Clears the previous role's interview report |
| /report | Current topic answers including aptitude, project response and optional résumé |
| /review, /defense | Public repository or sample, then ordered answers for the latest snapshot |
| /project, /milestone, /assess | Topic and optional AI flag, milestone index or reflection text |
| /schedule | Creates a planner notebook for path, recovery or project |
| /publish | Explicit flag to extend the revocable career link |
| /debug | Python text for static analysis only, no revision |
| /studio | Topic and reading or owned notebook ID, optional AI flag. Creates a new course without modifying the pathway |
| /academy/{skill} | Opens or creates a private reading course without modifying the pathway |

## Identity and résumé sharing

- GET /api/auth/options returns Firebase and demo availability flags.
- POST /api/auth/firebase takes email, password and action (login or register). It accepts only completed Firebase password exchanges. The response contains a local alias and sets the PRISM session cookie. Provider tokens stay on the server.
- POST /api/auth/demo/{profile} creates an independent session for maya, leo or ira when enabled. The sample data is explicitly labeled.
- POST /api/pathway/publish accepts revision, enabled and optional experience. Detailed disclosure requires both switches. The existing résumé endpoint resolves current settings on every read. Turning off basic Skill DNA sharing also clears experience disclosure.
- The career profile may include resumeOrigin for phone links. GET /api/career/verify/{token} returns no-store HTML. Invalid, revoked and expired demo records return 404.

## Launchpad

Use the session cookie and the current pathway revision on private writes except interval sync and revocation. The server reads the owner from the session. The [request models](../backend/launchpad/routes.py) define lengths and supported options.

| Method | Under /api/launchpad | Purpose |
|---|---|---|
| GET | empty path | Private overview, skills, assessment history, learning intervals, targets, résumé versions and sharing state |
| PUT | /profile | Replace personal fields, target role, applications, projects and portfolio theme |
| POST | /assessment, /submit | Issue a shuffled single or multiple-select task and consume it once |
| POST | /coding | Sync deduplicated foreground intervals for the current account |
| POST | /coach | Offline checklist or explicitly selected Ollama or Groq feedback |
| POST | /resume | Save a reviewed structured résumé |
| GET | /resume/{key}/{fmt} | Owner PDF, tex or zip download. PDF supports inline=true |
| POST | /preview, /publish | Preview selected evidence, then supply X-Preview-ID as preview_id with approved=true |
| DELETE | /publish | Revoke the current snapshot and its PDF |
| GET | /verify/{token}, /verify/{token}/resume | Public snapshot and optional approved PDF. Unavailable links return 404 |

Use the existing pathway review and defense endpoints for public repositories and the existing career grade endpoint for isolated execution. The tutor accepts provider values groq or ollama and defaults to groq. Explicit Ollama requests never fall through to Groq.

## Local roadmap and model suggestions

POST `/api/launchpad/roadmap` with a current pathway revision and a profile containing the draft role, goal, session minutes and optional job text. PRISM derives skill gaps on the server. Ollama receives the role, goal, gap names and minutes. The three to five sessions, experiment and hypothesis are a private suggestion. Save accepted edits using the profile endpoint. Students can manually arrange up to twelve sessions of 10–180 minutes.

POST `/api/notebooks/{book}/local-model` with a prompt to request a preset for an owned notebook. Both endpoints use PRISM_OLLAMA_MODEL and validate against the existing fixed experiment types, size and noise bounds. A missing model returns 503 and an invalid draft returns 502. No generated programs execute. The separate Train action uses PRISM's synthetic dataset.
