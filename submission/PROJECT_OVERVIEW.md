# PRISM reviewer guide

**Problem.** A student revising from a slide deck can see the worked answer yet miss the assumption that makes it correct. Reading progress alone cannot distinguish recognition from independent recall. A study group also needs a way to share a diagram without sharing individual results.

**Approach.** A PRISM notebook links sources, examples, editable simulations and assessment history. A student can change an edge weight, predict the effect, inspect a trace and answer an independent question. A wrong answer can lead to a prerequisite. An owner can open a drawing challenge to members while keeping the assessment history private.

## Evaluate one claim at a time

| Question | Best evidence | Boundary |
| --- | --- | --- |
| Can a visitor test a hypothesis? | [Two-route experiment](DEMO_GUIDE.md) | Public reading and interaction only |
| Does the next exercise respond to evidence? | [Assessment handler](../backend/learning.py) and LRN03 in the [matrix](FEATURE_EVIDENCE.csv) | Handwritten recovery rules and fixed probabilities |
| Does compilation produce a usable course? | [Compiler](../backend/compiler.py) and [end-to-end exercise](../tests/studio.spec.ts) | Two authored curricula, extraction or optional generation |
| Can classmates collaborate privately? | [Sharing](../backend/sharing.py) and [board operations](../backend/board.py) | Board edits are opt-in. Materials are shared as text. |
| Are the experiments real? | [Model card](../docs/ML_MODEL_CARD.md) and [training handler](../backend/playgrounds.py) | Small synthetic examples |
| Can work leave the notebook? | [PowerPoint export](../evidence/sample_outputs/graph-algorithms.pptx) | Template-based layout |

## Why combine these workflows?

A document search can locate the original passage. A simulator can show a counterexample. A quiz can test a second attempt. PRISM keeps those steps tied to one notebook so a learner can revisit the example behind a mistake. The value to evaluate is whether this reduces the work of finding, testing and revisiting a concept.

## How to measure impact

A proposed pilot would compare students using the same authored lesson with and without the editable trace. Use new graphs of comparable difficulty, record baseline answers, then measure the proportion solving an unseen graph immediately and one week later. Track time to first correction and withdrawals separately. Report group sizes and uncertainty. Streaks and generated files are activity signals. There are no measured learning gains to report yet.

## Evidence conventions

Each row of [FEATURE_EVIDENCE.csv](FEATURE_EVIDENCE.csv) identifies a capability and a specific observation. Browser and API rows point to reproducible checks. Fixture rows exercise simulated provider responses. Missing provider rows check graceful failure. Manual rows describe reviewer actions without claiming test coverage. The baseline column identifies the application revision behind the evidence. [Submission metadata](submission.json) records unavailable release information as null.

See [architecture](../docs/ARCHITECTURE.md), [privacy](../SECURITY.md), [implementation limits](../docs/IMPLEMENTATION_STATUS.md) and [release checklist](SUBMISSION_CHECKLIST.md).
