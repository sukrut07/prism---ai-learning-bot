# Study tools

Open the Study Desk and choose **Knowledge compiler**, **Whiteboard**, **Playgrounds** or **Academic hub**. These shortcuts use a personal notebook. To work in a specific notebook, open it and expand **Features → Study tools**. On a phone, tap **Features** again to switch tools.

## Build a course and check progress

1. Select **Knowledge compiler → Machine learning from scratch**, set 30 days and choose **Compile notebook**. This creates a new notebook. **Graph algorithms** is the second built-in course. Each has interactive lessons, authored checks and topic-specific demonstrations. Code challenges use the graph course and require the isolated runner.
2. For a reading course, paste material, choose a notebook source or extract the text of a supported file. The local compiler samples up to 42 substantial sentences, groups them into at most seven lessons and builds missing-word exercises. Provide at least two English sentences of 20 characters or more, each with several different words. Check the extracted text before compiling.
3. Optionally send the objective and reading to Gemini. PRISM validates lesson and question structure, including whole-number grading keys. Check the content and answers against your references. A separate YouTube option searches by topic and level, then distributes suggested videos across lessons. Check that each recommendation fits its lesson.
4. Open the learning tree, review an example and attempt an independent check. The length setting distributes assignments over 1–120 days. Level adjusts time estimates and informs the Gemini prompt. The course includes lesson sources, a roadmap, slides, flashcards and a mini-project. Custom courses use the shared playground catalog.
5. Open **Cortex**. Two consecutive correct independent checks meet a skill criterion. A prerequisite can unlock another skill while the reading remains accessible. The daily quest suggests a gap or next check. A corrected misconception appears in recovery once the skill criterion is met. The knowledge passport records this evidence privately.
6. Take the mixed final. It draws one question per lesson from the same question bank. A retake can repeat questions. Use it as a self-check. The final score is separate from the passport.

## Experiment with a concept

Enter “gradient descent” in **Playgrounds** and try a learning rate of 0.10 for ten steps. Starting at zero, each update subtracts the learning rate times twice the difference between the current parameter and five. The result is **4.4631** and the squared error is **0.2882**. Try a rate above one to see the error grow.

![Gradient descent controls, computed values and parameter curve](images/playground.png)

The browser runs seven simulations covering gradient descent, sorting, probability, CPU scheduling, ball trajectories, genetic search and fuzzy logic. Use the selector, search by concept or request a Gemini configuration. The server checks the scene name and numeric bounds. The browser renders a built-in component.

Eight experiments run on the PRISM server with scikit-learn. All use the same seeded 240-point synthetic dataset. Vary the noise and any model-specific control. Keep the split fixed for a fair comparison.

| Experiment | What the score measures |
| --- | --- |
| KNN, logistic regression, decision tree, random forest, neural network | Accuracy on 60 held-out examples after fitting 180 examples |
| Linear regression | Mean squared error predicting the second coordinate from the first on the 60 test points |
| Principal component analysis | Mean squared reconstruction error on the test points after projection to one dimension |
| K-means | Silhouette score on all 240 points |

**Save to experiment tracker** keeps a run in this notebook. Open **Research & projects → Experiment tracker** to record a hypothesis or compare results. Compare runs using the same metric and task.

## Whiteboard and group challenges

Draw with the pen, line, box, ellipse or text tools. **Tidy sketch** approximates simple shapes. **Send drawing to Gemini Vision** submits a snapshot for transcription, suggested derivation feedback and ordered steps. Verify the mathematics independently. **Animate a concept** opens the simulation catalog.

The board starts private. Invite a classmate through **Members**, then use **Collaborative challenge → Open board to members**. Current and future members can see all marks, add drawings and undo their own work. They keep read-only access to the usual shared materials. Only the owner can clear the board, request vision feedback or change board access. Close the board to stop sharing. Refreshes occur every three seconds. If two people edit the same revision, refresh and retry the rejected change. Each board supports 250 marks.

## Practice, lectures and interviews

- **Question transformer** accepts a question or an extracted file. Try “Explain Dijkstra’s algorithm” for a worked set with numerical, multiple-choice, coding, oral and applied exercises. Other topics have local self-study prompts. Gemini can draft tailored questions and solutions.
- **Lecture companion** records timestamps from the moment the tool opens. Add definitions, notes and doubts. Review unresolved doubts and try a local recall quiz or a Gemini quiz. Save before leaving. The current transcript is limited to 24,000 serialized characters. Copy longer transcripts before clearing.
- **Viva & interview** uses a topic, optional reference notes and your answer to ask follow-up questions. Local feedback checks reference terms and offers practice cues. Gemini can assess completeness and suggest an exercise. Speech input depends on browser support and explicit consent. The browser may transmit audio to its speech provider. PRISM saves lecture text only.
- **AI council** requests two to six perspectives from one Gemini model. Compare theory, implementation, criticism, research evidence, assessment and mentoring. These are perspectives from the same model, so check sources independently.

## Research and code

In **Research & projects**, append paper excerpts with names and page numbers. The project mentor offers a local five-step plan and lets you schedule work. The method visualizer can step through sentences. Local evidence checks highlight missing citation markers. Gemini can draft a technical plan, compare research gaps, suggest an implementation, map skills or evaluate claims against the selected evidence. Treat suggested gaps as hypotheses. Dataset search queries public Hugging Face listings. Check licenses and documentation at the source.

In **Code workshop**, start with the two-file example. Select a node to read a file and follow its imports. Load up to 24 local files for a temporary view, using the first 40 KB of each. For GitHub, enter a public owner/repository, list files and import selected files. The list covers up to 250 eligible paths. Imported source text becomes visible to notebook members. Connections are inferred from filenames and import statements, so aliases and dynamic imports can be missed.

Step through the factorial call stack, repair guided Python examples, review classroom code hygiene examples, test a mock JSON contract or simulate a Git conflict. These exercises model specific cases. Use the configured Judge0 runner for general programming tasks. Practice SQL runs a single restricted SELECT against a fresh, six-row in-memory database and displays the query plan.

## Academic hub

- In the inbox, paste one task per line, for example `2027-01-19 Submit database report`. Extract the tasks, check the dates and add them to your planner. You can break an assignment into steps locally or request a Gemini breakdown.
- Set each subject’s credit count, attendance threshold, classes attended, completed weight and points earned. Adjust the forecast for the remaining assessment. Results are estimates based on the inputs you supply.
- Review the last seven days of checks, lesson reviews and corrections. The calendar flags multiple deadlines on the same day in the current notebook and suggests free dates for preparation and review.
- Search the personal wiki for related notes connected by shared terms. The document vault stores private attachments up to 5 MB each. Vault files stay outside shared materials and AI requests. They are stored in the application database and included in its backups.

## Optional Chrome extension

1. In Chrome, open `chrome://extensions`, enable developer mode and use **Load unpacked** to select the [extension directory](../extension).
2. In extension options, set the trusted PRISM address. It defaults to `http://127.0.0.1:5173` for local development.
3. Highlight text, right-click and choose **Study selection in PRISM**. Review the text and select **Review for explanation**. Edit the excerpt before choosing whether to send it to Gemini.

The extension passes up to 2,000 characters in a URL fragment. It can appear in browser history. Avoid private excerpts. The extension does not scrape whole pages or submit selections automatically to Gemini.

## Running the tools

Install the updated Python dependencies and migrate to `011_pathways` using the [deployment guide](../DEPLOYMENT.md). The built-in courses, local quizzes, file diagrams, SQL and model training work with the local PRISM API and no provider credentials. Gemini, YouTube search and Judge0 require separate configuration. GitHub and Hugging Face discovery require network access. See the [verification report](../EVALUATION_REPORT.md) for test coverage.
