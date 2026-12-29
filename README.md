# PRISM · Learn what matters

[![Verify PRISM](https://github.com/sukrut07/prism---ai-learning-bot/actions/workflows/verify.yml/badge.svg?branch=main)](https://github.com/sukrut07/prism---ai-learning-bot/actions/workflows/verify.yml)

**An interactive academic notebook that helps you decide what to study next.** Trace an algorithm, change its inputs, test your understanding and revisit the prerequisite behind a mistake. Keep your sources, notes and presentations alongside the lesson.

**[Open PRISM on Vercel](https://prism-ai-learning-bot-znvc.vercel.app/)** · [Classroom walkthrough](#run-a-classroom-walkthrough) · [Try a lesson](#try-a-lesson) · [Plan your day](#plan-your-day) · [Study tools](docs/STUDY_TOOLS.md) · [Run locally](#run-locally) · [Explore the tools](#explore-the-tools) · [Verify the project](#verify-the-project) · [Developer guide](#developer-guide)

## PRISM Launchpad

Open [Launchpad](http://127.0.0.1:5173/workspace?view=launchpad) from **Code & career**. For an initial walkthrough, choose Python in **Assessments**, study a lesson, then take a check. Compare your evidence in **Skill Passport**. Use **Placement Preparation** to save a target role and job description.

Add projects and save your personal details in **My Portfolio**. Open **Resume Builder**, review the generated text, and save a private version for PDF, XeLaTeX or Overleaf ZIP download. Changing templates rebuilds the current draft. Return to **My Portfolio**, select public fields and preview the exact snapshot before approving it. Anyone holding the resulting QR link can read the selection until expiry or revocation. Sharing a PDF shares its full contents, including any contacts inside it. Revocation stops future downloads and cannot remove copies already saved.

After the [local prerequisites](#run-locally), run `.venv/bin/python -m alembic upgrade head` before starting a regular API. For a separate local setup run `npm run api:local` and `npm run dev -- --host 127.0.0.1` in two terminals. That launcher migrates prism-local.sqlite automatically and disables live cloud providers and code execution. For coding assessments use the regular API with a configured isolated runner. See [testing and model setup](TESTING.md#local-tutor-and-terminal-benchmark) and [Launchpad architecture](docs/ARCHITECTURE.md#launchpad).

## Ryze Hacks 2026 · Learning and Career Development OS

[Watch the 1m 45s walkthrough](evidence/PRISM-Ryze.mp4) · [Captions](evidence/PRISM-Ryze.srt) · [Rubric and evidence](submission/JUDGING_CRITERIA_MATRIX.md) · [Devpost draft](submission/DEVPOST.md)

**Try the [no-login demo](http://127.0.0.1:5173/sample)** after [starting PRISM](#run-locally). Expand **Try Skill DNA**, select DSA and answer “Stack” to the first question. Select **Serve next** to compare the queue and stack. Try the printer question with B. Alternatively, follow the Python prerequisite recommendation and pass two checks to return to DSA. Refresh to reset this public session.

### How Skill DNA chooses the next exercise

The [React skill map](src/features/dashboard/SkillMap.jsx) shows two results from the [pathway API](backend/pathway.py). **Role coverage** measures completed work across the target skills. **Next exercise** depends on missed checks and prerequisites, so the lowest score does not always come first.

```mermaid
flowchart TB
    subgraph guest["Public demo · /sample"]
        G["React Trial<br/>Keep up to 50 answers"]
        D["POST /api/pathway/demo<br/>Grade the answer history"]
        T["Temporary check results<br/>Reset on refresh"]
        G --> D --> T
    end

    subgraph privatePath["Signed-in workspace"]
        W["React Career<br/>Set role or submit answer"]
        A["POST /api/pathway/role<br/>POST /api/pathway/answer"]
        S[("Account pathway<br/>Revision-checked writes")]
        R["GET /api/pathway<br/>Read account progress"]
        W --> A --> S --> R
    end

    subgraph engine["FastAPI · skills.py"]
        E["Owner's evidence<br/>CodeLab attempts and Academy results"]
        N["Build skill nodes<br/>Passed checks, labs and concept credit"]
        C["Role coverage<br/>Average the scores on the role's route"]
        P["Select a target<br/>Missed check, unfinished skill, then lowest score"]
        F["Resolve prerequisites<br/>Require the first two checks of each parent"]
        N --> C
        N --> P --> F
    end

    T -->|Trial checks only| N
    R -->|Saved checks and role| N
    R --> E --> N
    C --> M["React SkillMap<br/>Skill scores, role coverage and next action"]
    F -->|Focus and reason| M

    classDef trial fill:#dcfce7,stroke:#15803d,color:#14532d
    classDef account fill:#dbeafe,stroke:#2563eb,color:#172554
    classDef logic fill:#ede9fe,stroke:#7c3aed,color:#2e1065
    classDef result fill:#fef3c7,stroke:#b45309,color:#451a03
    class G,D,T trial
    class W,A,S,R,E account
    class N,C,P,F logic
    class M result
```

**Why Python can show 14% while role coverage shows 2%.** Python has seven available credits across three checks, three labs and one Academy credit. Passing one check earns 1/7, rounded to 14%. If the other five skills on the AI/ML Engineer Intern route are at zero, the rounded average is 2%.

The [recommendation rules](backend/skills.py) follow prerequisite links. A missed DSA check can send you back to Python until you pass its first two checks. Once there are no missed checks, a pending lab retry or an incomplete Code Defense can take priority.

### A five-minute evaluation

1. Create a local account at [Study Desk](http://127.0.0.1:5173/workspace). Select **Skill DNA & pathways** in Features. Select a target role, complete a skill check and reload. Inspect the score breakdown. Use the moon button for dark mode.
2. Open **AI Academy** from DSA or ML for interactive lessons, videos, simulations and independent checks. Other nodes open reading courses. **Schedule pathway** adds dated study tasks to a new notebook. Use the productivity hub for planning, focus and review.
3. In **Groq tutor**, choose a notebook and preview excerpts before sending. Choose **Search locally** for cited passages without a key. With Groq configured, try Socratic mode or a different reply language. **Roadmap CodeLab** offers staged challenges, offline hints and Python diagnostics. A configured Judge0 runner is required to earn lab credit.
4. Open **Code Intelligence → Try sample project**. Inspect the import graph, proposed changes and generated tests. Submit Code Defense. A public GitHub repository can replace the sample. [View the review capture](evidence/ryze-review.png).
5. Open **Career Studio**, answer a round and explain a project. Schedule its recovery plan. [Inspect a scored round](evidence/ryze-report.png). **ProjectForge** creates a skill-specific brief and architecture. Check a milestone and schedule the remaining steps.
6. In **Generative AI Studio**, paste two substantial paragraphs or select a source notebook. Generate a course with checks, a mind map, notes and slides. Open **Skill DNA & résumé** to create a revocable link. Publishing additional scores and repository defense requires a separate opt-in.

The graph measures coverage of specific exercises. It makes no prediction about employability. The public demo supports diagnostics and graph lessons. Personal records, GitHub imports, projects and sharing require an account.

[Adaptive architecture](docs/ARCHITECTURE.md#ryze-hacks-learning-loop) · [Feature boundaries](FEATURE_REGISTER.md#ryze-hacks-2026) · [Verification](EVALUATION_REPORT.md) · [AI disclosure](submission/AI_ASSISTANCE.md) · [Deployment](docs/DEPLOYMENT.md)

![The PRISM landing page showing white light dispersing through a rotatable prism](docs/images/prism.png)

Use the **sun and moon** to change themes and the **grid** button to hide or restore the landing grid. Press **⌘ K** or **Ctrl K** on the home page to find a destination. Try typing “flashcards” and pressing Enter. In the signed-in workspace, the same shortcut searches notebooks.

## Start from the home page

Scroll past the optics demonstration to **From notes to recall**. The workflow shows how to gather notes, test your memory and plan another review. The three cards describe the seven public graph lessons, two-minute classroom intervals and default 25-minute focus timer. The last video interval can be shorter.

![Workflow placard, five bubble shortcuts and study benefits](docs/images/study-guide.png)

Choose **lessons** to explore the sample. Use **notes**, **practice** and **progress** for recall in this browser. **Planner** opens the daily planner after sign-in. Escape closes the shortcuts. The menu button opens them again.

## Run a classroom walkthrough

Use two browser profiles so the teacher and learner have independent sessions. Start from the illustrated **Study tour** on the home page. Swipe between lessons, local recall and the learner demo, or use the arrow keys. The **Recall deck** rotates every four seconds. Pause it or reveal an answer to read at your own pace.

![Illustrated study tour and four-card recall deck](docs/images/study-tour.png)

1. **[Sign in](docs/images/login-mobile.png).** Choose a local account or configured Firebase account. Sign in directly or choose **Continue to setup** to pick a start page and review it. An existing private link takes priority.
2. **Create a room.** In **Menu → Notes & planning**, choose **Classrooms & Meet**. The creator becomes the teacher. Share the invite code privately with the second account. Joining exposes the learner’s username, points and streak to room members.
3. **Post a lecture.** Use a direct, browser-playable HTTPS MP4 or WebM up to two hours long. Select **Preview & split**, then write a question, two distinct choices and the correct choice for each interval. PRISM calculates boundaries in the original recording. It does not transcode or host the video. Use a stable link that everyone in the room may access.
4. **Set an assignment.** Add instructions and a deadline. To demonstrate overdue flags in a disposable room, choose yesterday for both deadlines.
5. **Study in the second profile.** Join with the code, play a segment, answer the checkpoint and press play for the next part. A wrong answer rewinds that part. Submit a written response and check your rank. Open **Revision** after completing the lecture.
6. **Review in the first profile.** The teacher dashboard refreshes every 30 seconds while active. Select **Refresh room** for an immediate update. Compare completion bars, expand a learner’s row and check that overdue flags clear. Flags appear in the dashboard after the UTC due date. They do not send email.

### Example recording of four minutes and 35 seconds

| Playback interval | Suggested checkpoint | Cumulative points after passing |
| --- | --- | ---: |
| 0:00–2:00 | Which structure keeps BFS in order? | 10 |
| 2:00–4:00 | Which vertex does Dijkstra settle next? | 20 |
| 4:00–4:35 | Can two edges cost less than one? | 30 |

```mermaid
flowchart TD
  Teacher[Teacher creates room] --> Invite[Student joins by code]
  Teacher --> Split[Preview recording and author checkpoints]
  Teacher --> Task[Set assignment and deadline]
  Invite --> Watch
  Split --> Watch[Play current segment at 1x]
  Watch --> Quiz[Answer checkpoint]
  Quiz -->|Incorrect| Watch
  Quiz -->|Correct| Credit[Save 10 points and UTC study day]
  Credit -->|More parts| Watch
  Credit -->|Finished| Revision[Revision]
  Credit --> Board[Room leaderboard]
  Task --> Reply[Student submits response]
  Reply --> Report[Teacher dashboard]
  Revision --> Report
  Task --> Due{Past due and incomplete?}
  Split --> Due
  Due -->|Yes| Flag[Flag for follow-up]
  Flag --> Report
```

The chart shows how points accumulate in the example above. A retry adds no points until the learner passes that checkpoint.

```mermaid
xychart-beta
  title "Example lecture score"
  x-axis ["Start", "Part 1", "Part 2", "Part 3"]
  y-axis "Points" 0 --> 30
  bar [0, 10, 20, 30]
```

**Focus camera** is opt-in and needs browser permission on localhost or HTTPS. A local face detector checks approximate head position. If the face leaves view or the tab is hidden during playback or a quiz, a red countdown starts. Returning within ten seconds clears it. Otherwise the current segment rewinds or the quiz selection clears. Stop the camera at any time. PRISM sends neither images nor focus estimates to the teacher. A face in view cannot prove attention, and browser throttling can delay a check.

**What counts toward progress?** The guided player blocks seeking and speed changes. The server checks elapsed time, segment order and answers. Members can see the original URL, so these controls apply to credit inside PRISM. The leaderboard awards ten points once per passed part. Consecutive UTC days with at least one pass extend a streak. Missing submissions and incomplete recordings are prompts for follow-up, independent of camera use.

For a solo session, open **Menu → Notes & planning → Study timer**. The animated digits follow focus, break, countdown and stopwatch modes. Reduced-motion preferences suppress digit transitions. The regular sidebar remains available for keyboard search.

## Review the project in three minutes

Start with the [timed demo](submission/DEMO_GUIDE.md) or [reviewer overview](submission/PROJECT_OVERVIEW.md). The central question is whether a learner can test a prediction, spot a mistake and find the next exercise in the same notebook.

| What to inspect | Where to look |
| --- | --- |
| Reproduce the path change from 4 to 3 | [Graph walkthrough](#can-two-edges-cost-less-than-one) and [simulation code](src/simulations/graph.ts) |
| Match a claim to a test | [43-row evidence index](submission/FEATURE_EVIDENCE.csv) and [review questions](submission/JUDGING_CRITERIA_MATRIX.md) |
| Inspect an actual export | [Eight-slide PowerPoint](evidence/sample_outputs/graph-algorithms.pptx) |
| Understand the AI and its limits | [Model card](docs/ML_MODEL_CARD.md), [data sources](docs/DATASET_CARD.md) and [tool registry](docs/TOOL_REGISTRY.md) |
| Prepare the submission | [Checklist](submission/SUBMISSION_CHECKLIST.md), [assistance disclosure](submission/AI_ASSISTANCE.md) and [machine-readable overview](submission/submission.json) |

The demo runs locally without provider keys. The recording is local. Public video hosting and deployment remain unverified. See [implementation status](docs/IMPLEMENTATION_STATUS.md) for dependencies and outstanding checks.

## Why PRISM stands out

A student can finish reading Dijkstra’s algorithm and still struggle to explain why a longer route takes less time. PRISM gives the student a graph to experiment with and a separate question to check their reasoning. If the check reveals a gap, PRISM can point back to weighted paths or priority queues and then return to the original lesson.

Three design choices make this useful.

- **The lesson is an experiment.** Change a weight and replay the algorithm. At each step, inspect the queue, visited vertices, distances and the operation that changed them.
- **Progress has a meaning.** Reviewing a lesson records reading activity. Independent checks determine whether the lesson criterion is met. A learner can explore the sample freely without changing personal statistics.
- **The core demonstration works without provider keys.** Both authored courses, graph simulations, grading, local passage search and document exports run with the application. Gemini, live video search and remote code execution can be configured separately.

## Try a lesson

After [local setup](#run-locally), open the [public Graph Algorithms notebook](http://127.0.0.1:5173/sample). No account is needed. Choose **Dijkstra’s algorithm** in the tree or search for it in **List view**.

![Seven lessons in the Graph Algorithms prerequisite tree with Dijkstra’s algorithm selected](docs/images/learning-tree.png)

### Can two edges cost less than one?

1. Open **Simulation**. The direct edge from A to B costs 4. Predict whether going through C will improve the distance.
2. Select **Next step** three times. At step 4, the queue holds C with cost 1 and B with cost 4.
3. Continue until the algorithm checks C → B. Going through C costs 1 + 2, so the tentative distance to B drops to 3.
4. Expand **Edit undirected graph**. Change `B C 2` to `B C 6` and replay. The route through C now costs 7. Watch B keep the direct cost of 4.
5. Switch to **BFS** and compare the trace. BFS counts edges here, while Dijkstra adds their weights.

<img src="docs/images/dijkstra.png" alt="Dijkstra simulation at step four showing a direct route to B and a cheaper first step to C" width="580">

### Turn the preview into a study plan

Open the [Study Desk](http://127.0.0.1:5173/workspace), create an account, choose **AI Academy → Explore sample notebook**, then select **Make private copy**. The copy starts with its own history. In a lesson, select text to make a note, use **Practice** for a guided question, then try **Check** independently.

Two consecutive correct independent checks satisfy the lesson criterion. A missed Dijkstra check can send you to **Weighted paths** or **Priority queues and min-heaps**. Passing that prerequisite leads back to a different question in the original lesson. Refresh to verify that saved progress resumes.

See the [Academy walkthrough](docs/DEMO_NOTEBOOK_GUIDE.md) for the eight-slide deck, programming exercises and revision schedule.

## Try the dashboard and phone résumé

At [Sign in](http://127.0.0.1:5173/login) choose Maya for machine learning, Leo for backend development or Ira for analytics. Each opens a fresh, isolated demo with clearly labeled sample activity. Use a regular account to return to saved work after signing out. [Firebase setup](docs/DEPLOYMENT.md#firebase-and-demos) is optional.

Hover over an **ⓘ** beside a feature, tab to it or tap it to see its purpose and a first step. Select a bar to inspect that day’s activity. **Open skill map** takes you to the recommended practice. Animated chart fills and the rotating study sculpture respect reduced motion.

![Demo study desk with a tool hint, next exercise and patterned activity chart](docs/images/insight-full.png)

In [Skill DNA & résumé](http://127.0.0.1:5173/workspace?view=passport), choose what evidence to include, then **Create verification link**. Scan the QR with a phone camera or use **Scan a résumé** on the login screen to read a QR photo. The [phone layout](docs/images/insight-phone.png) separates logged study time from assessed skill coverage. [Configure a reachable address](docs/DEPLOYMENT.md#phone-verification) before distributing a code. **Revoke link** invalidates both the code and URL.

## Find a workspace feature

Open **Features** on the left to search the workspace and notebook tools. On phones, tap **Features** to open the same menu. Choose a notebook in **Notebook tools use** before launching a tool, or leave it on your personal study desk. From a notebook, the same sidebar puts its tools first. Bookmark a dashboard or notebook feature to reopen it after signing in.

Open **Menu** at the upper left to browse numbered groups. Choose **Portfolio → My Portfolio** to preview your work or **Résumé → Resume Builder** to tailor a draft. The panel stays fixed while you scroll the dashboard. Press Escape to close it.

![PRISM workspace menu with numbered navigation groups](docs/images/study-menu.png)

![Study desk with a searchable navigation sidebar and links to dedicated dashboards](docs/images/workspace-sidebar.png)

## Plan your day

Open the signed-in [Study Desk](http://127.0.0.1:5173/workspace). Choose **Daily planner** under **Productivity**. Pick a day, select **Add task** and choose a notebook. Try adding “Trace Dijkstra’s algorithm from vertex B” as a study task. Check it off, open **Activity trends** and switch the chart to **Tasks**. The planner shows work by due date, while the chart credits the day you finished it.

[Daily planner](http://127.0.0.1:5173/workspace?view=daily) · [Activity trends](http://127.0.0.1:5173/workspace?view=analytics) · [Daily focus](http://127.0.0.1:5173/workspace?view=focus) · [Study heatmap](http://127.0.0.1:5173/workspace?view=heatmap) · [Badges](http://127.0.0.1:5173/workspace?view=badges)

- **Explore your history.** Compare activity, focus time or completed tasks across 7, 14 or 30 days. Select a bar, a focus point or a square on the 13-week heatmap to revisit that date. Arrow keys move between heatmap days and Enter opens the selected plan.
- **Set a focus goal.** Edit the 50-minute target, then open the timer. Saved focus and stopwatch sessions fill the ring. Breaks do not count.
- **Build a streak.** Opening the workspace while signed in counts once per local calendar day. A return visit with an active session counts too. Select any of the six badges to see the next milestone or review progress.

## Share a notebook

1. In a notebook you own, choose **Members → Generate code & QR**. Copy the code or link, or have a classmate scan the QR with their phone camera.
2. The recipient can also open **+ Notebook → Join notebook** on the Study Desk and enter the code. Signing in from the link preserves the invitation. Confirm **Join notebook** to appear in the owner’s member list.
3. Reopen the notebook from the Study Desk or notebook picker. Select **Refresh materials** to see the latest changes or **Leave notebook** to give up access.

Anyone with an active code and an account can read the text of current and future sources, slides, documents, diagrams and roadmaps. Notes, grades, tasks and focus history stay private. **Disable invite** blocks new joins. **Remove** revokes that member’s access and retires the current invite. Neither action can recall text already viewed or saved.

For a phone scan, open PRISM at a URL both devices can reach before generating the QR. A link to `127.0.0.1` or `localhost` points to the device opening it.

## Build your own course

Open the **Study Desk → Knowledge compiler**. Try **Machine learning from scratch** for 30 days. PRISM creates a notebook with a learning tree, lesson sources, a presentation, flashcards, scheduled practice, a mini-project and a mixed final. You can also build a reading course from your own material. Gemini drafting and YouTube search are optional.

Open a notebook and expand **Features → Study tools** to continue.

- **Cortex** suggests the next check, tracks corrected mistakes and records independently checked skills.
- **Playgrounds** includes seven simulations and eight scikit-learn experiments. Adjust a parameter, run the model and compare results in the experiment tracker.
- **Whiteboard** lets you sketch a solution or open a challenge to notebook members. Sharing the board is a separate owner action. Members can draw on the open board while shared study materials remain read-only.
- **Question transformer**, **Lecture companion** and **Viva & interview** offer practice from text and readings. Optional speech tools depend on the browser. **AI council** uses a single Gemini request for several viewpoints.
- **Research & projects**, **Code workshop** and **Academic hub** bring paper excerpts, dependency diagrams, SQL exercises, deadlines, grade scenarios and private documents into the notebook.

[Follow the study tools guide](docs/STUDY_TOOLS.md) for a worked experiment, available integrations, limits and optional Chrome extension setup.

## Explore the tools

| What you want to do | Where to start | What you can do |
| --- | --- | --- |
| Plan an exam week | Study Desk and Smart Start | Enter a topic, goal, days and time budget. Replan unfinished days while preserving completed tasks. |
| Find a claim in lecture notes | Import sources and AI study aid | Import a document, search for a term and follow a passage locator back to its context. Local search matches text. |
| Keep an idea from a lesson | Notetaker | Save selected text, add a title and tags, search notes and reopen them for editing. |
| Explain a topic to classmates | Creation studio | Start with a source, revise slide headings and content, then download a presentation or document. Export options depend on the artifact. |
| Study in short sessions | Study timer | Run a focus interval, short or long break, custom countdown or stopwatch. Running clocks stay in the browser. |
| Study together | Classrooms & Meet | Create a class, share assignments and attach a Google Meet link. The host manages the meeting URL. |
| Practise away from the network | [Local recall](http://127.0.0.1:5173/local/library) | Make a study set, reveal answers and rate recall. Offline use requires the compiled app to finish caching on a first online visit. |
| Explore light | [Landing page](http://127.0.0.1:5173/) | Rotate a prism, sphere, block or lens. Switch between white light and red or blue laser light. The illustration is qualitative. |

### Two authored courses

| Course | Contents | Experiment |
| --- | --- | --- |
| Graph Algorithms | Seven lessons covering graph structure, representations, weighted paths, BFS and DFS, min-heaps, Dijkstra and Prim | Change a graph, step through a traversal, or disconnect a vertex and inspect Prim’s result. The course also includes two coding exercises, an eight-slide deck and 20 cards. |
| Machine Learning Fundamentals | Four lessons on linear regression, loss, gradient descent and neural networks | Adjust weight and bias for five observations. Inspect mean squared error, apply a gradient step and try ReLU. Open this course from the signed-in Study Desk. |

Smart Start also builds plans for other topics. These plans use an outline and time allocation. Authored courses have their own simulations, questions and grading rules. [Content authoring guide](docs/CONTENT_AUTHORING.md)

### Where AI fits

**Source lookup** finds relevant passages using lexical retrieval. Check the cited passage before reusing a claim. **Smart Canvas** can ask Gemini to plan up to five approved tool calls. The server validates the arguments, records job status and preserves successful results when another tool fails. The [tool registry](docs/TOOL_REGISTRY.md) describes the available actions.

**Learning GPS** uses graded attempts and prerequisite rules. Its Bayesian Knowledge Tracing estimates use fixed demonstration parameters. The project has no measured predictive accuracy or student training dataset. See the [model card](docs/ML_MODEL_CARD.md) and [dataset card](docs/DATASET_CARD.md).

## Run locally

Use **Node 24**, **Python 3.11** and Git. The commands below assume a macOS or Linux shell. If you already have a checkout, start at `npm ci` in the repository root.

```sh
git clone https://github.com/sukrut07/prism---ai-learning-bot.git
cd prism---ai-learning-bot
npm ci
python3.11 -m venv .venv
.venv/bin/python -m pip install -r backend/requirements.txt
.venv/bin/python -m alembic upgrade head
.venv/bin/python -m uvicorn backend.main:app --port 8765
```

Leave the API running. In a second terminal at the same repository root, run `npm run dev`. Open [PRISM](http://127.0.0.1:5173/) or check [API health](http://127.0.0.1:8765/api/health). By default the API stores local data in SQLite.

For background Canvas jobs, run `.venv/bin/python -m backend.worker` in a third terminal with the same database and provider configuration as the API.

<details>
<summary><strong>Optional services and configuration</strong></summary>

Use [.env.example](.env.example) as a reference. Supply server settings through the environment of the API and worker processes. Compose reads the project `.env` file. Keep credentials out of browser code and Git.

| Capability | Requirements |
| --- | --- |
| Groq tutor, mock interviews and opt-in project and course drafts | Set `GROQ_API_KEY` in the local `.env` and restart FastAPI. The model is configurable with `GROQ_MODEL`. |
| Gemini explanations, planning and generation | `GEMINI_API_KEY` and `GEMINI_MODEL` |
| Live YouTube discovery | `YOUTUBE_API_KEY`. Curated playback also needs network access. |
| Program execution | Separately isolated Judge0 service with `CODE_RUNNER_URL` and optional `CODE_RUNNER_TOKEN`. The editor can open without execution. |
| Scanned documents and narrated media | Tesseract for OCR. FFmpeg and a supported speech engine for narration. |
| Production hosting | Set `PUBLIC_SITE_URL` before the frontend build and configure `FRONTEND_URL`, `DATABASE_URL` and secure cookies on the server. |

Read [deployment instructions](docs/DEPLOYMENT.md) and [security limitations](SECURITY.md) before exposing the API publicly.

</details>

<details>
<summary><strong>Troubleshooting</strong></summary>

- **The preview heading appears without the course.** Check API health on port 8765. The static page contains a summary. React loads the interactive course from the API.
- **Sign-in returns an origin error.** Use the documented frontend address or add the exact development origin to `FRONTEND_URL` and restart the API.
- **A Canvas job stays queued.** Start the worker from the repository root and check that both processes use the same database.
- **Offline recall does not load.** Test the production build on localhost or HTTPS after the service worker is ready. Vite development mode is for online work.
- **A sitemap points to localhost.** Set the actual public origin and rebuild. See [site discovery](seo/README.md).

</details>

## Verify the project

The [GitHub Actions workflow](.github/workflows/verify.yml) runs on pushes to main and pull requests. The badge above links to current results. For a local check with Chrome installed, run the following after installing dependencies.

```sh
npm run lint
npm run typecheck
npm test
.venv/bin/python -m pytest -q backend/tests
npm run build
npm run e2e:built
```

The compiled browser suite starts FastAPI on port 8791 with fresh SQLite migrations and live providers disabled. It exercises a real browser through account creation, source retrieval, editable exports, assessment recovery, notes, timers, mobile navigation and offline recall.

| Evidence | What to inspect |
| --- | --- |
| [Verification report](EVALUATION_REPORT.md) and [test commands](TESTING.md) | Recorded results, scope of the checks and remaining warnings |
| [Backend tests](backend/tests/test_workspace.py) | Cross-account access, stale edits, private copies, provider failures and recovery |
| [Browser scenarios](tests/) | Reproducible workflows for lessons, notebooks and discovery |
| [Feature register](FEATURE_REGISTER.md) | Implemented tools, external dependencies, experimental estimates and planned work |

## Developer guide

| Area | Where to make changes |
| --- | --- |
| Home page | [Landing](src/landing) groups the optics scene, product tour and interactive career map. |
| Local recall | [Recall](src/features/recall) contains the note library and study logic. [Legacy.jsx](src/Legacy.jsx) connects them to the local routes. |
| Career planning | [Launchpad screens](src/features/launchpad) share controls and state helpers. [Launchpad services](backend/launchpad) handle routes, roadmap generation, evidence and résumés. |
| Shared interface | [Shared components](src/shared) include the theme, counter and scroll stack. |
| Tests | Frontend unit tests live beside the code they cover. [API tests](backend/tests) and [browser tests](tests) cover workflows across features. |
| Engineering guides | Start with [architecture](docs/ARCHITECTURE.md), [frontend ownership](docs/FRONTEND_CONVENTIONS.md) and [backend ownership](docs/BACKEND_CONVENTIONS.md). |

```mermaid
flowchart LR
    Browser[React and Vite] -->|Authenticated requests| API[FastAPI]
    Browser -->|Local recall| Local[Browser storage]
    API --> DB[(SQLite or PostgreSQL)]
    Worker[Canvas worker] -->|Claim jobs and save results| DB
    Worker --> Gemini[Gemini]
    API --> Providers[Optional providers]
    API --> Runner[Isolated Judge0 service]
```

| Area | Entry points |
| --- | --- |
| Routing and interface | [React entry](src/main.jsx), [notebook layout](src/layouts/NotebookPage.jsx), [frontend conventions](docs/FRONTEND_CONVENTIONS.md) |
| Learning and simulations | [Academy](src/features/academy/), [simulation code](src/simulations/), [learning path schema](docs/LEARNING_PATH_SCHEMA.md) |
| API and persistence | [API guide](docs/API_DOCUMENTATION.md), [database schema](docs/DATABASE_SCHEMA.md), [backend conventions](docs/BACKEND_CONVENTIONS.md) |
| Operations | [Architecture](docs/ARCHITECTURE.md), [deployment](docs/DEPLOYMENT.md), [crawler files](seo/README.md), [security](SECURITY.md) |

When contributing a lesson, validate both curricula, test the read-only preview and make a private copy. Keep grading answers and private runner cases on the server. For changes to user-visible behaviour, update the feature register and verification report alongside the tests.
