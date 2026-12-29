# Frontend ownership

- `src/main.jsx` owns routing and preserves the public optics and local recall routes.
- `src/shared/Theme.jsx` applies the shared appearance preference. `src/landing/LandingHeader.jsx` owns home navigation, quick find and the mobile menu. Keep landing shortcuts separate from signed-in notebook search.
- `src/workspace/Workspace.jsx` owns the signed-in shell, query client, palette and route transitions. Keep private data in the account-scoped query client. Clear it on logout.
- `src/workspace/navigation.js` groups dashboard views, notebook features and AI tools. Register new sidebar destinations there and in the appropriate renderer. Keep account-level views in `?view=` and notebook tools in `?book=…&feature=…`. The optional `context` selects a notebook when returning to the workspace. It grants no access.
- `src/features/dashboard` renders Smart Start, recent work, activity and queue actions. `src/layouts/NotebookPage.jsx` binds a notebook, active tool and Canvas job subscription.
- `src/features/academy` renders the graph, lessons, resources, challenges and schedule. `src/simulations` owns local state transitions. Keep algorithm state deterministic and test it with Vitest.
- `src/shared/study.ts` defines the dashboard and action contracts. `src/workspace/api.ts` centralizes cookie requests and API errors. Incrementally type new contracts and use query keys scoped by notebook.
- `src/layouts/desk.css` builds on the original variables and reduced-motion styling. Verify list navigation, keyboard focus, light and dark themes and 390px width.

For a new simulation, add an algorithm to the lesson schema and Simulator dispatch, then define the inputs, transition history, accessible labels and completion behavior. Avoid importing Monaco, React Flow or Three.js from the entry bundle.

- Keep home page visuals in `src/landing/optics`, walkthroughs in `src/landing/tour` and the career example in `src/landing/career-map`.
- Keep the note library and study helpers in `src/features/recall`. In `src/features/launchpad`, use one component per screen and keep shared form fields in `Controls.jsx`.
- Place unit tests alongside the modules they exercise. Run them with `npm test`.
