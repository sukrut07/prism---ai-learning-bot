# Feature register

| Status | Scope |
|---|---|
| Implemented and tested locally | Account registration, sessions, private notebooks, explicit idempotent legacy recall import, PDF/text passage retrieval, source locators, editable artifact revisions, PPTX/DOCX/SVG exports, graph questions, grading and review scheduling |
| Implemented locally with partial test coverage | DOCX/PPTX/XLSX ingestion, image OCR, PDF/PNG/WAV/MP4 export, dataset statistics, arithmetic evaluation, Dijkstra lab, phone capture, public GitHub file import, local recall PWA |
| Requires external services | Gemini tutor, Smart Canvas planning, AI-generated artifacts, audio transcription, roadmaps, YouTube search, Judge0 compilation and benchmarks. Crossref and public GitHub depend on network and provider availability |
| Experimental | Fixed-parameter Bayesian Knowledge Tracing, lexical notebook retrieval, scope-limited tool routing and benchmark comparisons |
| Partially implemented | Roadmaps have editable daily tasks. CodeLab has a single-file Monaco editor, Python AST checks and runner support. PowerPoint has editable source-derived slides and source-based text editing. Slides, media and diagrams use limited layouts. The DSA demonstration covers a subset of the requested live-provider workflow |
| Planned | Semantic/vector retrieval, streamed tutoring, full academic profile and onboarding, rich canvas layout and chart editing, calibrated or trained ML models, broader exam subjects, full science simulation library, Google Drive/Calendar and private GitHub OAuth, general cross-device offline reconciliation, production deployment and operational load tests |

The dashboard notetaker supports multiple private plain-text notes per account. Students can create, manually save, reopen and edit a note without creating a notebook.

The signed-in dashboard now keeps the tutor, source imports, notetaker, exports, editable roadmaps, recall, labs and assessments on one page. A private default notebook is created on first use. The document converter exports all extracted passages to a text-based PDF. The topic-based roadmap builder works without an AI key. Timer modes include focus, short and long breaks, custom countdown and stopwatch, with browser persistence per account.

PRISM classrooms use invite codes. Hosts can save a Google Meet URL for members. Google handles creation and admission to the actual call.

The dashboard has a collapsible right-hand feature panel and a stationary, colour-reactive background grid. Selecting a feature opens it in the main workspace. The URL records the selected feature for refresh and browser navigation. On small screens the feature list opens from the right and closes after selection.

Opening or refreshing the workspace now starts with a searchable notebook chooser. Creation lives in its collapsed management section. Switching notebooks reopens that chooser. The feature panel sits on the left. The dashboard grid uses static lines, recycled hover cells and pointer-driven prism parallax, with reduced-motion support.

The dashboard feature panel and tool views omit Optics lab, Interactive graph lab and CodeLab benchmarks. Smart Canvas no longer offers the graph-lab action.
