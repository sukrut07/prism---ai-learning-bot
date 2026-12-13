# Tool registry

The Smart Canvas allowlist in backend/canvas.py exposes explain, slides, diagram, document, roadmap, math and videos. Gemini chooses up to five declared functions. Pydantic validates the topic and count. The server dispatches to known handlers and commits notebook results together. Model output cannot choose arbitrary code to execute.

The direct tool endpoint also supports source retrieval, CSV profiling, Crossref discovery, Python syntax checks and explicit isolated code submissions. Execution requires a configured external Judge0 service.

Interactive Canvas calls also accept the interactive declaration. The server validates a discriminated block union for text, equations, tables, charts, inert code, flashcards, self-checks, concept chains, simulations and navigation. Source references, videos, executable program results and editable artifacts reuse the notebook result renderers. A multi-action failure records per-tool feedback alongside valid outputs. If all actions fail, the job fails. See [registration conventions](docs/BACKEND_CONVENTIONS.md).
