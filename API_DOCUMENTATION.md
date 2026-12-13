# API

Run the API and open [/docs](http://127.0.0.1:8765/docs) for interactive request and response schemas. Authentication uses a cookie scoped to /api.

| Operation | Endpoint |
|---|---|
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

Updates to editable artifacts require the loaded revision. A stale edit returns 409. Missing provider credentials return 503. Invalid documents and inputs return a validation error.

## Study Desk routes

All paths below use /api. Only the template preview is public in this group.

| Method and path | Contract |
|---|---|
| GET /dashboard?offset=0 | Owned books, metrics, weekly events, queue, resources, class updates, worker alerts and eight recent creations |
| GET /search?q=term | Search titles and tags using two to 100 characters |
| GET /notebooks/templates/graphs | Public lessons and question prompts |
| POST /notebooks/demo?template=graphs | Idempotent account sample. Use ml for the secondary course |
| POST /notebooks/{book}/duplicate | Fresh copy with remapped material IDs |
| GET or PATCH /notebooks/{book}/learning | Read state or submit an action with its revision. The next state includes a new revision. Stale actions return 409 |
| POST /plans | Topic, goal, days, minutes, prior knowledge, resource and language preferences, optional ai flag |
| POST /notebooks/{book}/replan | Updated goal and learning revision. Completed days are retained |
| GET /notebooks/{book}/videos | Topic, language, level, duration and optional page token |
| POST /notebooks/{book}/challenge | Concept, language and code. Returns aggregate test feedback |
| POST /notebooks/{book}/artifacts/{key}/copy | Copy the current saved draft |
| POST /classrooms/{room}/assignments | Host submits title, ISO due date and material |
| GET /notes or PUT /notes/{id} | Account-owned notes with optional notebook, tags and revision |

Learning actions are enumerated by backend.learning.Action. For an independent check send action check, the current revision, concept ID and integer answer. The server selects the question and records evidence. Reset is restricted to samples.
