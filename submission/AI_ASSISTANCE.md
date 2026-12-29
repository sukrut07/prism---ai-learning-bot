# Assistance and attribution

OpenAI Codex assisted with implementation, debugging, browser verification, evidence preparation and documentation. The project owner supplied product requirements and visual references. This disclosure covers the work recorded here. The team should add any other tools, reused work and contributor details before submitting.

Playwright recorded the running application with a disposable account and a synthetic repository. The walkthrough uses macOS Samantha speech synthesis and FFmpeg encoding with captions. No live model responses appear in the recording.

PRISM uses existing open-source packages. [Frontend dependencies](../package.json) include React, Three.js, React Flow, Recharts and Monaco. [Server dependencies](../backend/requirements.txt) include FastAPI, SQLAlchemy, scikit-learn and document processing libraries. Review their license terms when distributing the project.

Runtime assistance is separate. The learner can request Gemini drafting or feedback. The built-in graph algorithm, local passage lookup, numerical examples and independent answer comparisons are implemented in code. [Tool registry](../docs/TOOL_REGISTRY.md) documents the boundaries.

## Ryze Hacks 2026 update

Codex assisted with the adaptive policy, rubric and lesson writing, repository analyzer, Groq integration, dashboard, tests and documentation. The product request and screenshots supplied the design direction. The implementation uses original PRISM components. No OrbitBridge code or interface was imported.

Runtime Groq requests can include a learner's chosen context, interview conversation, course reading, or project topic and skill. Review the preview and avoid personal data. Gemini remains optional in the older studio tools. Both can produce incorrect explanations or assessment content. Generated courses should be checked against the reading before use. Topic scoring, code checks, résumé keyword matching and project reflection scoring are deterministic. AI-generated text alone cannot earn a runner pass.
