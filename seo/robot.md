# PRISM public discovery guide

PRISM publishes two learning experiences for visitors. The [crawler rules]({{origin}}/robots.txt) and [XML sitemap]({{origin}}/sitemap.xml) describe the crawlable site. This Markdown document explains their scope.

## Public learning pages

| Canonical page | Available on first response | Available after JavaScript loads |
| --- | --- | --- |
| [Home]({{origin}}/) | Heading, workspace description and a link to the sample | Rotatable optical models, light controls and study navigation |
| [Graph Algorithms]({{origin}}/sample) | Course heading, summary and a link to the home page | Prerequisite tree, searchable lessons, graph simulations, code examples and curated resources |

Both pages include a canonical link, a description, Open Graph fields, a summary card and JSON-LD. The landing page describes a WebApplication. The sample describes a LearningResource. Tracking parameters and client-side lesson selections do not create additional sitemap entries.

## Public reference material

- [Short index]({{origin}}/llms.txt) links to project guides, evaluation evidence and technical references.
- [Extended guide]({{origin}}/llms-full.txt) describes the shortest-path experiment, course structure, feedback rules, optional providers and limitations in one document.
- [Project README](https://github.com/sukrut07/prism---ai-learning-bot/blob/main/README.md) includes screenshots and a reproducible walkthrough.
- [Feature register](https://github.com/sukrut07/prism---ai-learning-bot/blob/main/FEATURE_REGISTER.md) distinguishes available functionality, experiments and future work.

## Scope and privacy

The sitemap omits sign-in, device capture, private notebooks and browser-local study tools. These application pages request no indexing. A visitor can open the public sample without a session. Saving personal learning activity requires an account and an appropriate notebook.

The API enforces ownership independently of the crawler policy. Public previews omit assessment keys and private program tests. The public guides contain no learner records, access tokens or private documents.

## Verification

The [test guide](https://github.com/sukrut07/prism---ai-learning-bot/blob/main/TESTING.md) covers raw HTML previews, crawler file types, canonical links, redirects, unknown URLs and private page metadata. The [verification report](https://github.com/sukrut07/prism---ai-learning-bot/blob/main/EVALUATION_REPORT.md) records outcomes and known limits. See [security guidance](https://github.com/sukrut07/prism---ai-learning-bot/blob/main/SECURITY.md) for hosting considerations.
