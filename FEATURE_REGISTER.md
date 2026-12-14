# Feature register

| Status | Scope |
|---|---|
| Implemented and tested locally | Account registration, sessions, private notebooks, explicit idempotent legacy recall import, PDF/text passage retrieval, source locators, editable artifact revisions, PPTX/DOCX/SVG exports, graph questions, grading and review scheduling |
| Implemented locally with partial test coverage | DOCX/PPTX/XLSX ingestion, image OCR, PDF/PNG/WAV/MP4 export, dataset statistics, arithmetic evaluation, Dijkstra lab, phone capture, public GitHub file import, local recall PWA |
| Requires external services | Gemini tutor, Smart Canvas planning, AI-generated artifacts, audio transcription, roadmaps, YouTube search, Judge0 compilation and benchmarks. Crossref and public GitHub depend on network and provider availability |
| Experimental | Fixed-parameter Bayesian Knowledge Tracing, lexical notebook retrieval, scope-limited tool routing and benchmark comparisons |
| Partially implemented | Roadmaps have editable daily tasks. CodeLab has a single-file Monaco editor, Python AST checks and runner support. PowerPoint has editable source-derived slides and source-based text editing. Slides, media and diagrams use limited layouts. Live-provider validation requires a configured environment |
| Planned | Semantic/vector retrieval, streamed tutoring, full academic profile and onboarding, rich canvas layout and chart editing, calibrated student mastery models, broader exam subjects, full science simulation library, Google Drive/Calendar and private GitHub OAuth, general cross-device offline reconciliation, production deployment and operational load tests |

## Daily planning and productivity

The signed-in Study Desk shares tasks with personal notebooks. Browse weeks, jump to overdue work, add study tasks, assignments or exams, edit dates and titles, complete, reopen or delete tasks. A daily progress bar tracks the selected date. The focus ring uses saved timer sessions and an account goal of 5–480 minutes.

Recharts displays activity, focus and task history with prior-period comparisons. Each review, attempt, saved session and dated completion counts as one action. The heatmap distinguishes sign-in days from study actions. Sample and archived notebooks are excluded. Charts leave older completions without a recorded time undated.

The current and best streaks count distinct local visit dates starting with the first recorded visit. The six badge thresholds are one visit, three consecutive days, three completed tasks, five reviewed lessons, 60 focus minutes and ten correct checks. Badges reflect current evidence, so reopening tasks can lock a badge again. The interface supports both themes, keyboard navigation and reduced motion.

## Study tools

The [study tools guide](docs/STUDY_TOOLS.md) describes the eleven notebook tools and their limits. Knowledge compiler builds a private course from an authored curriculum, reading text or an optional Gemini draft. Cortex combines skill prerequisites, daily check recommendations, recovery, a private passport and a mixed final. The study board persists drawings and supports opt-in member challenges with revision checks.

Playgrounds runs seven browser simulations and eight server-side scikit-learn experiments on seeded data. Research tools track runs, organize methods and schedule project work. Code workshop maps imports, illustrates factorial execution and provides guided repairs, code hygiene, mock HTTP, Git and restricted SQL exercises. The academic hub includes an inbox, breakdowns, weekly reports, deadline suggestions, subject forecasts, related notes and private files.

Question transformation, lecture notes and viva practice have text-based local modes. Vision analysis, tailored exercises, council roles, research assistance and suggested simulations require Gemini. Public dataset and repository discovery require network access. The optional unpacked browser extension hands selected text to the workspace for review. Microphone functionality requires permission and browser support.

## Notebook membership and timer layout

Owners can issue, copy, rotate and disable codes and QR links, see the member roster and remove viewers. Members join after sign-in, read shared materials, refresh and leave. Current and future sources, slides, documents, diagrams and roadmaps are shared as text. Viewing does not grant editing rights, access to personal work or classroom membership.

The study timer separates mode and duration fields, the clock and its controls, and a scrollable focus history with an empty state. Countdown intervals and breaks show elapsed progress.

## Study Desk and Academy

**AI study aid** keeps its ten tools in a sticky right-hand panel alongside the question editor and notebook activity. The selected tool has a checkmark and a lime highlight. When space is limited, the same choices appear in a dropdown above the editor. Draft questions survive switches to the code editor and back during the same visit.

The Study Desk opens after sign-in. It aggregates notebook activity, due cards, assessment evidence, classroom assignments, tasks, focus sessions and recent artifacts. The searchable palette opens on Ctrl/Cmd + K. Select **+ Create notebook** below the search box to name and open a new private notebook. A search term becomes the suggested title. Cancel or Escape returns to the same search. Notebook navigation uses collapsible groups on the left.

Graph Algorithms includes seven lessons, a prerequisite DAG, editable algorithm playback, two programming exercises, curated media, an eight-slide deck, diagrams, comparison sheets, a week-long schedule and 20 cards. Machine Learning Fundamentals includes four lessons and a regression simulator. Reading status and grading are separate. The public preview is read-only. The account sample can be reset or copied.

Notes support tags, search and selected passages. Hosts can post assignments and share a Meet URL. Timer modes include focus, breaks, countdown and stopwatch. Focus and stopwatch intervals are recorded on pause or completion. The dashboard excludes sample and archived notebooks from aggregate activity.

See [implementation status](IMPLEMENTATION_STATUS.md) for limits.

## Discovery and reliability

The landing page and read-only sample have static HTML previews, canonical links, Open Graph and structured metadata. Private routes request no indexing. The [discovery files](seo/README.md) publish at the site root. The production browser suite verifies the generated files and offline recall on a temporary database. Live indexing and search visibility depend on public deployment.

The [short index](seo/llms.txt) and [extended project guide](seo/llms-full.txt) publish as plain text. They explain the public demonstration, course progression, available integrations and evidence limits. The [crawler guide](seo/robot.md) describes the public scope. The [illustrated walkthrough](README.md#try-a-lesson) uses the default graph and one changed edge.

## Landing navigation

The home bar offers quick find (Ctrl/Cmd + K), sample and workspace links, direct access to the local library, practice and progress, and a compact menu on narrower screens. The light and dark theme preference applies across the app. The grid switch affects only the home page. Preferences persist in browser storage where available.

## Traceability

The [feature evidence matrix](submission/FEATURE_EVIDENCE.csv) maps representative workflows to files, endpoint paths, test names and known limits. Start with PUB01 for public exploration, LRN01 for compilation, COL02 for board permissions and ML02 for numerical experiments. A fixture checks a provider contract. A missing-provider test checks how the application behaves without credentials. Neither measures live response quality.
