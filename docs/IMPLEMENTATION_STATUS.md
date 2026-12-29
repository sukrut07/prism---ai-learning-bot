# Implementation status · 14 December 2026

PRISM is a React and FastAPI application. The [reviewer guide](../submission/PROJECT_OVERVIEW.md) explains the student workflow. The [evidence matrix](../submission/FEATURE_EVIDENCE.csv) identifies direct tests, simulated providers and manual checks.

| Environment | Available work | Conditions |
| --- | --- | --- |
| Public browser | Optics demonstration and Graph Algorithms preview | The initial HTML includes summaries. Interactive lessons need JavaScript and the API. |
| Browser storage | Local recall and review | Offline use requires a prior online visit to the compiled site. Browser storage can be cleared. |
| Local API with a migrated database | Accounts, notebook copies, source search, exports, compiler, checks, study tools, timers and planning | Sign in to persist work. SQLite is the local default. |
| Multiple accounts | Invite codes, shared text, drawing challenges, classroom assignments | Access to shared text, board editing and classroom membership are separate permissions. |
| Network services | Gemini feedback, YouTube discovery, repository browsing, dataset search and isolated execution | Each service has its own configuration and failure modes. [Deployment guide](DEPLOYMENT.md) lists the settings. |

## Where coverage stops

The authored catalog contains two courses. A generated outline has different coverage from an authored lesson with custom simulations and tested exercises. The reading compiler checks missing terms. It cannot establish conceptual understanding from an exact answer alone.

Board edits use revision checks. Simultaneous edits may require a retry. Full shared editing of notebook documents, private course publishing and automatic merging remain future work. Code challenges submit single programs to a separately configured runner. The dependency diagram approximates imports from filenames and text.

The [verification report](../EVALUATION_REPORT.md) covers local workflows. Live provider quality, institutional identity management, database recovery under load, student outcome studies and public uptime remain unverified. A successful build alone does not establish production readiness.
