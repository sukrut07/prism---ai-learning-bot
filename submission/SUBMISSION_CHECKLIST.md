# Release and submission review

## Repository evidence

- [x] [Demo sequence](DEMO_GUIDE.md), [feature index](FEATURE_EVIDENCE.csv) and [evidence hashes](evidence_manifest.json) are included.
- [x] The sample PowerPoint was exported through the application and reopened as eight slides.
- [x] [Verification report](../EVALUATION_REPORT.md) separates application tests from external service checks.
- [x] [Model assumptions](../ML_MODEL_CARD.md) and [data sources](../DATASET_CARD.md) describe the experiment limits.

## Before submitting

- [ ] Confirm the current event, eligibility, track, deadlines, rules, team details and submission ID in the organizer portal.
- [ ] Verify the release commit and its CI run. Repeat the demo from a clean checkout. Confirm public repository access from a signed-out browser.
- [ ] Review Git history for sensitive content and confirm permissions for all assets, demo inputs and dependencies.
- [ ] Set the production origin, migrate a backed-up database and test the actual hosted preview, privacy boundaries and provider configuration.
- [ ] Record the demo, check its duration, captions and sharing permissions. Add confirmed links and the event ID to [submission.json](submission.json).
- [ ] Review the [assistance disclosure](AI_ASSISTANCE.md) with the team before sending it.

A completed software test cannot confirm event eligibility or a submitted entry.
