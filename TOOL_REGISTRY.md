# Tool registry

The Smart Canvas allowlist in backend/canvas.py exposes explain, slides, diagram, document, roadmap, math, videos and lab. Gemini chooses up to five declared functions. Pydantic validates the topic and count. The server dispatches to known handlers and commits notebook results together. Model output cannot choose arbitrary code to execute.

The direct tool endpoint also supports source retrieval, CSV profiling, Crossref discovery, Python syntax checks and explicit isolated code submissions. Execution requires a configured external Judge0 service.
