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
