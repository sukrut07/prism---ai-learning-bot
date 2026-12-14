# Demonstrate PRISM in under three minutes

Start the [local application](../README.md#run-locally). Prepare a public tab at [Graph Algorithms](http://127.0.0.1:5173/sample) and a signed-in tab with a fresh private copy of that notebook. Use a test account. Close personal tabs and notifications before recording. This sequence works without external API keys.

| Time | Show | Suggested narration |
| --- | --- | --- |
| 0:00–0:20 | Open Simulation in the Dijkstra lesson. Point to the direct A–B edge. | “A student can memorize the term shortest path and still choose the wrong route. Which is cheaper here, one edge or two?” |
| 0:20–0:55 | Step through A, then C. Pause when B changes from 4 to 3. | “The route through C costs one plus two. B’s first distance was provisional.” |
| 0:55–1:15 | Change `B C 2` to `B C 6` in the graph editor and replay. | “One change reverses the answer. The direct route now costs four, compared with seven.” |
| 1:15–1:55 | In the private tab, submit a wrong independent check. Follow the suggested prerequisite. | “PRISM records the attempt separately from reading. It suggests the concept to revisit and offers another check.” |
| 1:55–2:30 | Open Knowledge compiler, choose machine learning for 30 days and compile. Show the tree and scheduled tasks. | “Thirty days sets the pace. This built-in course has four lessons, a project and a final.” |
| 2:30–2:50 | Open Playgrounds and animate ten gradient steps at 0.10. | “These are computed values. The parameter approaches five and the loss drops to about 0.29.” |

Leave ten seconds for transitions. If the graph is already edited, reload the public page before starting. If a check recommends a different prerequisite, describe the learner history that led there. A course copy starts with fresh assessment history.

## Inspect the result independently

- Compare the [simulation screenshot](../docs/images/dijkstra.png) with the step trace and [the algorithm](../src/simulations/graph.ts).
- Download the [eight-slide sample](../evidence/sample_outputs/graph-algorithms.pptx). The slides follow initialization, settling A and C, and a closing reasoning check. Reproduce the export with the Graph Algorithms account sample in Creation studio.
- Match the final screen against the [computed curve](../docs/images/playground.png). The [browser test](../tests/studio.spec.ts) checks both values.
- For a live provider demonstration, configure it separately and obtain permission for any uploaded material. A recorded local workflow is evidence of behaviour on that build.
