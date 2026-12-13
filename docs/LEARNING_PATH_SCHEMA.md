# Learning paths

The canonical schema is `backend.academy.Template`. Each JSON file in `backend/templates` declares a unique id, positive version, title, description, subject, difficulty, provenance, completion criteria, lessons, resources and artifacts. Lesson IDs are stable keys within a template. Each requires array points to prerequisite IDs. The loader rejects unknown references and cycles. Author prerequisites before their dependents.

Each lesson defines an objective, duration in minutes, explanation, example, misconception, simulation type, cards and questions. Question zero is guided. The remaining questions rotate independently. Expected integers and explanations stay in the backend manifest. A challenge contains the sample input, expected sample output and language-specific code. Private challenge cases live in the server handler.

The notebook stores a public path snapshot and learner data separately within study_state.data. Resume identifies a concept and tab or a document and passage. Reviewed timestamps reflect reading. Independent history contains server-computed correctness, question index, due time and a fixed-parameter BKT estimate. Two consecutive correct checks meet the displayed criterion. First failure triggers a hypothesis to check. The next due time is one day after a miss or three after a correct answer.

Smart Start plans use sequential milestone IDs, a previous-day dependency and user preferences. They support manual review and have no independent grade without validated questions. Their companion roadmap is an editable artifact. Replanning preserves reviewed and checked days.
