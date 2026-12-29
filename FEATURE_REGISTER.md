# Feature register

## Release verification and course previews

The [public sample](src/features/academy/Sample.jsx) switches between Graph Algorithms and Machine Learning Fundamentals using the [preview routes](backend/demo.py). Both previews omit assessment keys, private artifacts and recall cards. [Write request checks](backend/main.py) return consistent error headers and a retry delay when rate limited. GitHub verification requires successful coverage of every documented API operation. The [release check](scripts/check_release.py) tests a running deployment without signing in or changing data.

## Notebook dashboards

The Study desk lists notebooks first. Opening an owned notebook displays its [dashboard](src/features/dashboard/NotebookDashboard.jsx) with lesson progress, sources, tasks and a roadmap timeline. Recent creations opens a saved roadmap by notebook and entry ID. The [two-notebook browser test](tests/notebook-dashboard.spec.ts) checks separate progress and direct links. Shared notebooks keep their existing viewer page.

## Career examples and navigation

The [career walkthrough](src/landing/career-map/CareerMap.jsx) shows seven cards. The last three illustrate how lesson reviews, passed exercises and selected projects inform a Skill Passport, portfolio and résumé. Examples follow the selected career and use fictional data. The [workspace menu](src/workspace/WorkspaceMenu.jsx) opens Portfolio and Résumé tools directly and keeps their selected tab on reload.

## Campus hiring and career preparation

[Launchpad](src/features/launchpad/Launchpad.jsx) combines a private Skill Passport, adaptive checks, learning calendar, project showcase, résumé versions, portfolio publication and placement planning. [Evidence](backend/launchpad/evidence.py) uses owner-scoped Academy, CodeLab, interview and pathway records. [The API](backend/launchpad/routes.py) requires approval of the previewed snapshot. [The recruiter page](backend/passport.py) excludes raw assessment answers and notebook content. [Backend tests](backend/tests/test_launchpad.py) and [mobile workflow](tests/launchpad.spec.ts) cover export, ownership and revocation.

## Vercel deployment

[Project routing](vercel.json) serves Vite and a [containerized FastAPI service](Dockerfile.api) under one origin. Hosted deployments without PostgreSQL keep public lessons available. Without storage, the API returns 503 for database requests. The protected `/api/me` endpoint returns 401 when the cookie is missing. The private Canvas daemon polls PostgreSQL in production. [Deployment](docs/DEPLOYMENT.md#vercel-services) covers origin overrides, persistence, migrations and preview limitations.

## Groq tutor model

The [tutor](backend/career.py) defaults to `openai/gpt-oss-20b` when `GROQ_MODEL` is unset or blank. A missing model returns 503 with a configuration hint. To change models, set `GROQ_MODEL` on the server and restart the API.

## API readiness and tutoring

[Health](backend/main.py) checks database access and reports which integrations have server settings. [Notebook tools](src/workspace/NotebookTools.jsx) explain missing configuration and offer local reading with notebook citations or Academy excerpts. [Canvas events](backend/jobs.py) use the authorized request’s database. [Endpoint checks](backend/tests/test_endpoints.py) cover attachment deletion, copying, private challenge feedback, provider errors and account boundaries. See the [verification commands](TESTING.md).

## Workspace sign-in

The [workspace](src/workspace/Workspace.jsx) checks `/api/session` before loading private data and redirects signed-out visitors to sign-in with their destination preserved. [Login](src/workspace/Login.jsx) distinguishes site registration from Firebase sign-in, explains how to retry a rejected login and clears the password when switching between registration and sign-in. [Session tests](backend/tests/test_identity.py) cover revoked cookies, rejected credentials and retry.

## New account details

[Signup](src/workspace/Login.jsx) requires a preferred name, daily focus goal in minutes and matching passwords. The [server](backend/auth.py) validates the profile and sets the dashboard goal. The private menu shows the preferred name while shared work keeps the account handle. [Firebase](backend/identity.py) also requests a profile when a verified identity first creates a PRISM account. Existing accounts and temporary demos need no additional details.

## Local note library

The [note library](src/features/recall/NoteLibrary.jsx) lists the newest study sets first. Search by title or term, expand a set to preview its definitions, or choose Practice to start a round. Each set shows how many concepts you recalled. The editor accepts one term and definition per line, separated by a colon. Existing sets and ratings stay in the same browser storage. The [mobile library check](tests/library.spec.ts) covers validation, persistence, search and keyboard previews in dark mode.

## Landing page

The [optics cover](docs/images/optics-cover.png) fills at least the visible browser height. The header and interactive prism share this space. Scroll past the dashed divider to the [workflow placard and benefit cards](src/landing/tour/Workflow.jsx). The [bubble menu](src/landing/tour/BubbleMenu.jsx) links to lessons, notes, practice, progress and planning. It supports keyboard dismissal and reduced motion. The illustrated study tour and recall deck follow. When the controls need more space, the page grows to preserve access. See the [viewport checks](tests/shortcuts.spec.ts).

| Status | Scope |
|---|---|
| Implemented and tested locally | Account registration, sessions, private notebooks, explicit idempotent legacy recall import, PDF/text passage retrieval, source locators, editable artifact revisions, PPTX/DOCX/SVG exports, graph questions, grading and review scheduling |
| Implemented locally with partial test coverage | DOCX/PPTX/XLSX ingestion, image OCR, PDF/PNG/WAV/MP4 export, dataset statistics, arithmetic evaluation, Dijkstra lab, phone capture, public GitHub file import, local recall PWA |
| Requires external services | Gemini tutor, Smart Canvas planning, AI-generated artifacts, audio transcription, roadmaps, YouTube search, Judge0 compilation and benchmarks. Crossref and public GitHub depend on network and provider availability |
| Experimental | Fixed-parameter Bayesian Knowledge Tracing, lexical notebook retrieval, scope-limited tool routing and benchmark comparisons |
| Partially implemented | Roadmaps have editable daily tasks. CodeLab has a single-file Monaco editor, Python AST checks and runner support. PowerPoint has editable source-derived slides and source-based text editing. Slides, media and diagrams use limited layouts. Live-provider validation requires a configured environment |
| Planned | Semantic/vector retrieval, streamed tutoring, full academic profile and onboarding, rich canvas layout and chart editing, calibrated student mastery models, broader exam subjects, full science simulation library, Google Drive/Calendar and private GitHub OAuth, general cross-device offline reconciliation, production deployment and operational load tests |

## Magic Bento dashboard

[Study desk](docs/images/bento-desk.png) combines the adaptive recommendation, seven-day chart and four shortcuts. [Notebooks](docs/images/bento-library.png) shows filtered private and shared notebooks as illustrated covers. Expand Options on an owned notebook to pin, rename, duplicate or archive it. The compact list on Study desk still supports these actions.

The [local React component](src/features/dashboard/MagicBento.jsx) uses four columns, 12 px gaps, 20 px corners and a 200 px minimum row height. Narrow layouts switch to two columns or one. The 300 px spotlight, border glow, click ripple and entrance animation respect reduced motion. Shortcut hints appear on hover and keyboard focus, and stay visible on touch-only screens. Stars, tilt and magnetism are off.

## Guided navigation and learning evidence

- All 55 sidebar destinations have individual help popovers for hover, keyboard focus and touch. The Study Desk uses actual activity totals for a patterned seven-day chart and a prerequisite recommendation beside an original CSS 3D and SVG illustration. Select a skill bar on the résumé to open its practice node.
- Local login remains available. Optional Firebase email/password sign-up and sign-in use a server exchange and verified project tokens. Three one-click profiles provision independent private workspaces with synthetic history. Demo data is labeled on shared records. A demo link expires when its session ends.
- Public résumé links support downloadable QR codes, live camera scanning and local decoding of uploaded photos. The scanner opens only the verification path on this installation. Basic publication covers username, passed labs and dates. The first checkbox adds earned skill coverage and eligible Code Defense data. The second adds practice gaps, unassessed topics and aggregate focus time, sessions and lesson reviews. Scores reflect exercises, never years of employment.
- [Account tests](backend/tests/test_identity.py) and [QR workflow](tests/resume.spec.ts) cover account separation, optional disclosure and revocation. [Deployment notes](docs/DEPLOYMENT.md#phone-verification) explain phone connectivity.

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

The searchable **Features** sidebar lists 21 workspace views and 25 notebook features. Ten additional shortcuts open individual AI tools directly. Desktop users can collapse the panel or individual groups. At 850 pixels and below, Features opens a modal drawer with Escape dismissal. Selecting a notebook under **Notebook tools use** sets the target for notebook shortcuts. Opening a workspace view from an owned notebook keeps its ID in the URL. Shared readers retain the read-only interface.

**AI study aid** keeps its ten tools in the left sidebar. On small screens the same choices also appear in a dropdown above the editor. Draft questions survive switching to the code editor and back within the study aid. The selected dashboard or notebook tool is encoded in the URL. The planner date and unsaved form contents are session UI state and can reset on reload.

The Study Desk opens after sign-in. It aggregates notebook activity, due cards, assessment evidence, classroom assignments, tasks, focus sessions and recent artifacts. The searchable palette opens on Ctrl/Cmd + K. Select **+ Create notebook** below the search box to name and open a new private notebook. A search term becomes the suggested title. Cancel or Escape returns to the same search. Notebook navigation uses collapsible groups on the left.

Graph Algorithms includes seven lessons, a prerequisite DAG, editable algorithm playback, two programming exercises, curated media, an eight-slide deck, diagrams, comparison sheets, a week-long schedule and 20 cards. Machine Learning Fundamentals includes four lessons and a regression simulator. Reading status and grading are separate. The public preview is read-only. The account sample can be reset or copied.

Notes support tags, search and selected passages. Hosts can post assignments and share a Meet URL. Timer modes include focus, breaks, countdown and stopwatch. Focus and stopwatch intervals are recorded on pause or completion. The dashboard excludes sample and archived notebooks from aggregate activity.

See [implementation status](docs/IMPLEMENTATION_STATUS.md) for limits.

## Discovery and reliability

The landing page and read-only sample have static HTML previews, canonical links, Open Graph and structured metadata. Private routes request no indexing. The [discovery files](seo/README.md) publish at the site root. The production browser suite verifies the generated files and offline recall on a temporary database. Live indexing and search visibility depend on public deployment.

The [short index](seo/llms.txt) and [extended project guide](seo/llms-full.txt) publish as plain text. They explain the public demonstration, course progression, available integrations and evidence limits. The [crawler guide](seo/robot.md) describes the public scope. The [illustrated walkthrough](README.md#try-a-lesson) uses the default graph and one changed edge.

## Landing navigation

The home bar offers quick find (Ctrl/Cmd + K), sample and workspace links, direct access to the local library, practice and progress, and a compact menu on narrower screens. The light and dark theme preference applies across the app. The grid switch affects only the home page. Preferences persist in browser storage where available.

## Traceability

The [feature evidence matrix](submission/FEATURE_EVIDENCE.csv) maps representative workflows to files, endpoint paths, test names and known limits. Start with PUB01 for public exploration, LRN01 for compilation, COL02 for board permissions and ML02 for numerical experiments. A fixture checks a provider contract. A missing-provider test checks how the application behaves without credentials. Neither measures live response quality.

## Study Desk career practice

Groq tutor supports follow-up questions and mock interviews with a Groq key. Roadmap CodeLab contains six original PRISM exercises aligned with selected [Python](https://roadmap.sh/python) and [computer science](https://roadmap.sh/computer-science) topics. These are curated subsets. The app does not import roadmap.sh accounts or sync completion.

Skill DNA measures the fraction of these labs passed per track. The next step prioritizes unfinished attempts, suggests interview review after two unsuccessful submissions and advances after a pass. Each skill includes a practice question with feedback. Chat, drafts and interview answers do not earn credit. Chat and drafts last for the current desk visit.

A revocable link displays the username, per-track totals, passed tasks and first passing dates. The printable record verifies unproctored test results only. It cannot certify identity, authorship, employability or compliance. See [setup](docs/DEPLOYMENT.md).

## Context-aware academic tutor

Open **Study Desk → Groq tutor**. Choose **My workspace** to use personal notes, the selected CodeLab track and owned notebooks. Choose a single notebook to limit retrieval to that notebook and its linked notes. **No private material** is the default. Changing context clears prior turns. Upload a syllabus or paper through notebook Sources. Lesson objectives also supply a course outline.

**Preview excerpts** works without an API key. The server ranks text windows by keyword overlap and includes up to ten excerpts from notes, sources, documents, lesson objectives, review and assessment summaries, and roadmap milestones. The workspace includes CodeLab progress. Workspace search filters unrelated notebook text. A selected notebook can supply surrounding context even without an exact match. Each response retains the supplied excerpts for inspection. Select a numbered reference to read the corresponding passage. Verify claims against the original, as a model can misinterpret a source.

| Mode | Interaction |
|---|---|
| Answer | Worked explanation with references when material is available |
| Socratic | Hints and guiding questions |
| Exam | Select a 2, 5 or 10 mark response |
| Beginner | Analogies and definitions |
| Mathematics | Stepwise calculations, units and checks |
| Diagram | Flowcharts, mind maps and architecture diagrams rendered from validated graph data |
| Code | Explanations, pseudocode and execution traces. Use CodeLab for actual runs |
| Viva | One question at a time with follow-up feedback, optional browser speech and dictation |
| Research | Compare methods and limitations from uploaded papers |
| Revision | Key facts, formula sheets and recall prompts |

## Ryze Hacks 2026

**Skill DNA recovery.** A missed queue check opens a keyboard-operated queue and stack comparison. A printer scenario checks transfer. Passing the foundation and application checks in the prerequisite unlocks the next recommendation. Resetting the public trial clears the activity. See [browser checks](tests/pathway.spec.ts).

**Local tutor search.** Signed-in learners can retrieve up to three cited passages from Academy readings or their own selected material. TF-IDF ranks sentences in their original language. No provider receives the query or local conversation turns from this action. Conversation and translation require Groq. See [retrieval](backend/reading.py) and [access tests](backend/tests/test_pathway.py).

| Surface | Working behavior | Scope and limits |
|---|---|---|
| AI Academy | Existing Graph Algorithms and ML lessons plus private Python, SQL, Git and Design reading tracks | Simulations and curated media belong to the two authored templates. Other courses use text exercises |
| Tutor | Ten modes, automatic language selection and ten explicit reply languages, owner-scoped source retrieval | Groq is required for conversation. Excerpt preview works independently. Retrieval uses keywords |
| Roadmaps | Role goals, linked skill nodes, 21 graded items across six skills and aptitude, three difficulty bands, recovery and dated plans | Three target roles. Prerequisite routing uses two successful foundation/application checks. Plans are snapshots |
| CodeLab | Monaco, six exercises, complexity targets, Groq hints, Python AST feedback and isolated grading | Explicit loop depth is a heuristic. No local execution or unearned runner passes |
| Code Intelligence | Tree, import graph, selected source, static function descriptions, Python route summaries, duplicate body and unreachable statement checks, defensive hygiene suggestions, import cleanup diff, contract tests and README | Public GitHub only. Up to 4,000 paths, 12 eligible files, 40 KB per file. Large tree responses over 4 MB are rejected. JS/TS matching is lexical. Python findings are advisory. Generated tests check signatures, not full behavior |
| Career Studio | Role-based questions, DSA and aptitude, optional résumé keyword gaps, project explanation rubric and a schedulable recovery plan | One scored question per topic per round. Communication uses four English cues. Voice interviews are a separate Groq conversation |
| Skill DNA and passport | One point per topic check, Academy mastery milestone and completed associated lab. Role coverage averages target topics. Public links can optionally display scores and current repository defense | Defense tests recall of paths and imports from a snapshot. No proof of authorship. Sample defense stays private. Changing a repository replaces its review |
| Generative AI Studio | Course, quizzes, flashcards, editable artifacts and mind map from pasted material or owned sources | Local English cloze checks or validated Groq draft. Up to 16,000 input characters. Verify generated content |
| ProjectForge | Role and gap informed project, component diagram, milestones, planner handoff and reflection rubric | One active project. Reflection checks milestone completion and text cues, with no verified credit |
| Productivity Hub | Existing calendar, focus tracking, revision, analytics and one-click plan scheduling | Scheduling creates a separate editable notebook. Later changes do not sync back |

No-login trials use transient answers and never change persisted evidence. Results in the sample Academy are excluded from ordinary Study Desk metrics. The Skill DNA graph counts server-graded Academy mastery across owned, unarchived courses, deduplicated by concept within a topic.

## Classroom checkpoints

Teachers publish one question per 120 seconds of video, including any shorter final part. The server checks room access, playback intervals and answers, awards ten points per passed checkpoint, and computes UTC streaks. Members see class standings and their own responses. Only the teacher gets named missing-work flags and other members’ written submissions. See [classroom API](backend/lectures.py).

The teacher dashboard lives inside Classrooms & Meet. Teachers preview a direct HTTPS recording, write checks for the generated timeline and inspect responses. Students can enable an on-device MediaPipe face-position check for a ten-second reset, finish work without a camera, or replay completed recordings for revision. The browser restricts seeking and playback speed during assessed playback. This is a study aid, not proctoring or DRM.

## Navigation

The workspace Menu uses three animated cards with numbered sections. On phones it opens on the right. Expand a folder by clicking or dragging right, then choose a destination. Notebook tools reuse the current context. The public Local recall menu has separate cards and a compact staggered mobile menu.

The public [illustrated study tour](docs/images/prism-tour.png) sits below the live optics experiment. Its draggable carousel links to the sample, local library and demo accounts. The four-card practice deck rotates every four seconds and pauses on hover, reveal or manual pause. Reduced motion disables automatic rotation on entry.

## Classroom study and navigation

| Feature | Implementation | Verification |
| --- | --- | --- |
| Illustrated study tour, rotating recall cards, fixed left staggered menu, optional start-page setup and timer digits | [Showcase](src/landing/tour/Showcase.jsx), [Workspace navigation](src/workspace/WorkspaceMenu.jsx), [Login](src/workspace/Login.jsx), [Counter](src/shared/Counter.jsx) | [Keyboard, mobile, timer and setup](tests/shortcuts.spec.ts) |
| Room-scoped lectures, checkpoint scoring, written work, UTC streaks and overdue flags | [Classroom API](backend/lectures.py), [Teacher and learner dashboards](src/classroom/RoomBoard.jsx) | [Ownership, peer privacy and timing](backend/tests/test_lectures.py) |
| Normal-speed playback, revision and optional ten-second local focus reset | [Player](src/classroom/Player.jsx), [Focus camera](src/classroom/FocusCheck.jsx) | [Two-account browser workflow with synthetic video input](tests/lectures.spec.ts) |

The focus check estimates face position and tab visibility. It has no role in grading or teacher reporting. The server validates progress, while access to external recordings depends on their host.

## Local academic tutor

The [tutor](backend/career.py) supports an optional [Ollama provider](backend/local_ai.py) on loopback. The server selects the installed model and checks notebook access before generation. Local chat history stays separate from Groq and excerpt search. The [terminal benchmark](scripts/benchmark_ai.py) measures synthetic short-answer accuracy, latency and generation speed. See [local setup](TESTING.md#local-tutor-and-terminal-benchmark).

## Career walkthrough and editable roadmaps

The [landing walkthrough](src/landing/career-map/CareerMap.jsx) uses the supplied [ScrollStack](src/shared/scroll-stack/ScrollStack.jsx) with native page scrolling. A role picker updates a mind map, decision tree and project prompt. The next two cards explain a measured model experiment and the path to recruiter evidence. Motion preferences turn the stack into an ordinary reading sequence. The original optics controls, study tour and local recall remain available.

[Launchpad planning](src/features/launchpad/RoadmapEditor.jsx) accepts manual edits, a session length and an optional [Ollama draft](backend/launchpad/roadmap.py). The draft and its model settings stay unsaved until the learner accepts and saves. Students can also request a local suggestion in [Playgrounds](src/features/studio/Playgrounds.jsx). Model training uses the existing server-defined experiments.
