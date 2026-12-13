# Author an Academy notebook

Copy the smaller ml.json manifest under backend/templates with a new ID. Use original explanations and real examples. Specify prerequisites, a learning objective, a mistake to anticipate, an exercise, recall prompts and at least three distinct integer questions with worked feedback. Supply only tested simulations. Each artifact needs a valid concept, supported export kind and heading/text sections.

Use verified HTTPS resources from the approved hosts in backend/academy.py. Record the check date, relevant concept IDs and availability. Record failures explicitly. Keep provider keys and private tests outside the manifest.

Start FastAPI to validate every manifest. Provision a sample with POST /api/notebooks/demo?template=your-id after signing in. Add a named dashboard action and test duplicate initialization, copying, review, grading and export. For incompatible question changes assign a new template ID or migrate existing snapshots and retain the old grading rules. Existing accounts reuse the sample keyed by template ID.
