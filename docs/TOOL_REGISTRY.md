# Tool registry

The Smart Canvas allowlist in backend/canvas.py exposes explain, slides, diagram, document, roadmap, math and videos. Gemini chooses up to five declared functions. Pydantic validates the topic and count. The server dispatches to known handlers and commits notebook results together. Model output cannot choose arbitrary code to execute.

The direct tool endpoint also supports source retrieval, CSV profiling, Crossref discovery, Python syntax checks and explicit isolated code submissions. Execution requires a configured external Judge0 service.

Interactive Canvas calls also accept the interactive declaration. The server validates a discriminated block union for text, equations, tables, charts, inert code, flashcards, self-checks, concept chains, simulations and navigation. Source references, videos, executable program results and editable artifacts reuse the notebook result renderers. A multi-action failure records per-tool feedback alongside valid outputs. If all actions fail, the job fails. See [registration conventions](BACKEND_CONVENTIONS.md).

## Study tool dispatch

| Entry point | Handler | Input and result |
| --- | --- | --- |
| Knowledge compiler | [compiler.py](../backend/compiler.py) | Topic, level, duration and optional material produce an owned notebook. The course and grading keys are validated separately from the learner view. |
| Research, viva and council | [mentors.py](../backend/mentors.py) | A supported task and text produce bounded sections. The council checks role names and completeness. |
| Playground configuration | [mentors.py](../backend/mentors.py) | A proposed scene must match a registered simulation and bounded numeric parameters. Unsupported requests return 422. |
| Drawing feedback | [board.py](../backend/board.py) | An owner submits an image for structured transcription and suggested steps. |
| Model training and practice SQL | [playgrounds.py](../backend/playgrounds.py) | Local model controls produce metrics. A restricted query runs against a fresh practice table. |

The AI study aid’s ten choices are defined in [NotebookTools.jsx](../src/workspace/NotebookTools.jsx). The dashboard selection, Smart Canvas function allowlist and mentor task list serve distinct purposes. Adding a visible button alone does not register a server action.
