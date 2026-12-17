# PRISM public discovery guide

PRISM publishes two learning experiences for visitors. The [crawler rules]({{origin}}/robots.txt) and [XML sitemap]({{origin}}/sitemap.xml) describe the crawlable site. This Markdown document explains their scope.

## Public learning pages

| Canonical page | Available on first response | Available after JavaScript loads |
| --- | --- | --- |
| [Home]({{origin}}/) | Heading, workspace description and a link to the sample | Rotatable optical models, light controls, illustrated study tour and recall deck |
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

## How to interpret a public result

A search for a weighted shortest-path example should lead to [Graph Algorithms]({{origin}}/sample). A learner can follow the tentative distance to B as an edge weight changes. A search for the overall application should lead to [the home page]({{origin}}/). The optics illustration is qualitative. It does not calculate laboratory measurements.

Only the page summaries and navigation links are present in the initial HTML. The interactive graph, lesson data and model controls require JavaScript. The crawler directive for API paths also applies to public data requests. The initial summary is therefore the reliable description for a client that does not retrieve lesson data.

## Publishing checklist

1. Compare the hostname in the [sitemap]({{origin}}/sitemap.xml) with both canonical URLs. Build again if the hostname still points at a development origin.
2. Check that the [short guide]({{origin}}/llms.txt) and [extended guide]({{origin}}/llms-full.txt) return text. An HTML sign-in page or generic app fallback at either location indicates a routing error.
3. Open the public notebook in a fresh browser profile. A visitor should reach the simulation before creating an account. Personal progress requires sign-in.
4. Check the [feature evidence index](https://github.com/sukrut07/prism---ai-learning-bot/blob/main/submission/FEATURE_EVIDENCE.csv) for the tests behind the claims. Crawler availability, search ranking and student outcomes are separate questions.
