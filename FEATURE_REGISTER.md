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
