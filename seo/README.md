# PRISM discovery and indexing

PRISM has two public learning pages. A visitor can explore the optics demonstration on the home page and open the Graph Algorithms notebook without an account. The public guides explain these experiences and link to the code, test evidence and implementation limits.

[Project overview](../README.md) · [Deployment](../docs/DEPLOYMENT.md) · [Test instructions](../TESTING.md)

## Choose the right file

| Published path | Maintained in | Purpose |
| --- | --- | --- |
| `/robots.txt` | [robots.txt](robots.txt) | Crawler directives and an absolute sitemap reference. The lines beginning with `#` are comments. |
| `/robot.md` | [robot.md](robot.md) | A human-readable guide to public content, rendering, privacy and verification. |
| `/llms.txt` | [llms.txt](llms.txt) | Short index of the demo, teaching approach, implementation details and test evidence. |
| `/llms-full.txt` | [llms-full.txt](llms-full.txt) | Self-contained guide to lesson progression, supported tools, local behaviour, integrations and limitations. |
| `/sitemap.xml` | [Vite plugin](plugin.ts) | Absolute canonical URLs generated from the public page registry. |
| `/manifest.webmanifest` | [Vite configuration](../vite.config.ts) | App identity, theme, installation mode and icons. |

The source files live together here. Vite publishes the templates at the **site root**, replacing `{{origin}}` with the configured origin. Do not copy templates directly to a web server. The raw repository versions deliberately retain the placeholder.

## What a visitor or crawler receives

| Request | Expected response |
| --- | --- |
| `/` | HTML with a summary, a link to the sample, page metadata and WebApplication JSON-LD. React adds the interactive optics scene. |
| `/sample` | HTML with the Graph Algorithms heading, description, link home and LearningResource JSON-LD. React requests the read-only lesson data. |
| `/index.html`, `/sample/` or `/sample/index.html` | FastAPI redirects to the canonical path with HTTP 308 and preserves the request query. |
| `/login`, `/workspace`, notebook, capture and local recall routes | The application shell requests `noindex, nofollow`. FastAPI also sets the X-Robots-Tag response header. |
| API endpoints | Crawler rules exclude the API path prefix. The API separately validates access to private resources. |
| Unknown page or missing asset | FastAPI returns HTTP 404. The service worker limits navigation fallback to the three local recall routes. |

The [page registry](../src/seo/metadata.ts) supplies titles, descriptions, canonical URLs, Open Graph fields, a summary card and structured data. The [entry point](../src/main.jsx) updates the metadata on client navigation. Canonical links use fixed public paths, so referral parameters and active notebook IDs stay out of published URLs.

## Build and inspect locally

Start with the [project setup](../README.md#run-locally). For normal development, Vite serves the discovery files on port 5173. After editing a text template, restart Vite to refresh the in-memory copies.

For the compiled site, run the following from the repository root. The final command starts the API and serves the generated HTML from `dist`.

```sh
export PUBLIC_SITE_URL=http://127.0.0.1:8000
npm run build
npm run e2e:built
.venv/bin/python -m uvicorn backend.main:app --port 8000
```

In another terminal, inspect the public files and response headers.

```sh
site=http://127.0.0.1:8000
curl -fsS "$site/robots.txt"
curl -fsS "$site/sitemap.xml"
curl -fsS "$site/llms.txt"
curl -fsS "$site/llms-full.txt"
curl -fsS "$site/robot.md"
curl -sSI "$site/sample"
curl -sSI "$site/workspace"
curl -sSI "$site/unknown-page"
```

Expect exactly two sitemap locations, plain text for the crawler index and extended guide, Markdown for the policy guide and XML for the sitemap. A private HTML response should include the noindex header. The last command should report a 404.

## Publish a release

1. Supply the real HTTPS origin as `PUBLIC_SITE_URL` before the build. Leave out credentials, paths, query strings and fragments. An unset value defaults to loopback. Rebuild whenever the public domain changes.
2. Keep `FRONTEND_URL` configured independently for browser requests to the API. Configure TLS and secure cookies as described in [deployment](../docs/DEPLOYMENT.md).
3. Deploy the compiled files with [FastAPI](../backend/frontend.py) or reproduce its page rewrites and HTTP status codes on the production host. Serve `/robots.txt` and the documentation directly.
4. Repeat the inspection commands against the deployed origin. Confirm that canonical links, the social image and sitemap all use the public host. Check both page sources with JavaScript disabled.
5. Review the [discovery browser tests](../tests/discovery.spec.ts) and [route tests](../backend/tests/test_frontend.py) before publishing new public paths.

## Maintain the guides

- **A feature changes.** Update the [feature register](../FEATURE_REGISTER.md) and relevant guide sections. Identify optional providers and features that require a signed-in session.
- **A new page becomes public.** Update the metadata registry, public path lookup, generated HTML, server mapping and sitemap assertions together. Verify its unauthenticated response contains only public material.
- **A test result changes.** Record the tested environment and limitations in the [verification report](../EVALUATION_REPORT.md). The [workflow history](https://github.com/sukrut07/prism---ai-learning-bot/actions/workflows/verify.yml) tracks results by commit.
- **A document is added.** Link to its source and confirm the link resolves. Keep account names, private notebook URLs, bearer tokens, uploaded content, grading keys and private program cases out of every discovery file.

Publication helps readers find and evaluate the project. Search inclusion, rankings and external judging remain decisions of the respective services.

## Maintaining the public descriptions

Keep the two page descriptions in [metadata.ts](../src/seo/metadata.ts). The server-rendered preview, Open Graph fields and JSON-LD share that source. Change the registry before changing the expected sitemap in [discovery.spec.ts](../tests/discovery.spec.ts). Private feature additions belong in the study guide and evidence index, without learner URLs or invitation codes.

| Symptom | Where to look |
| --- | --- |
| A sitemap points at localhost | Check the build process environment and rebuild. Changing only the API environment leaves generated files unchanged. |
| A guide returns the application shell | Inspect the static asset routing and preserve the root filenames from the Vite plugin. |
| A private screen keeps a public title or canonical link | Reproduce the client navigation check in the discovery suite and inspect PageHead. |
| One guide differs between development and production | Restart Vite after editing the templates, then rebuild and compare the contents of dist. |

Use [the evidence matrix](../submission/FEATURE_EVIDENCE.csv) to review capability statements. Keep measured results in the dated evaluation report so crawler summaries stay useful across releases.

## Follow a public visit

```mermaid
flowchart LR
  Registry[Page registry] --> Build[Vite build]
  Templates[Four discovery templates] --> Build
  Build --> Map[Sitemap with two URLs]
  Build --> HTML[Static HTML and JSON-LD]
  Map --> Home[Home]
  Map --> Sample[Graph Algorithms]
  HTML --> Home
  HTML --> Sample
  Home --> Guide[Study workflow and quick access]
  Guide --> Sample
  Guide --> Tour[Interactive tour and recall deck]
  Tour --> Sample
  Sample --> Login[Sign in]
  Login --> Private[Private copy or classroom]
  Private --> Guard[Server checks each request]
```

The tour changes slides in place. Its dot selection, deck answers and swipe position create no new canonical URLs. The classroom description in the guides explains the feature without listing a room, invite, recording or participant. Keep the API exclusion in robots.txt and enforce membership independently in FastAPI.

| Surface | Sitemap entries | JavaScript disabled | Signed-in data |
| --- | ---: | --- | --- |
| Home | 1 | Heading, description and sample link | None |
| Graph Algorithms | 1 | Course summary and return link | None |
| Classroom and account views | 0 | Private shell with noindex | Authorized requests only |

For a release, set PUBLIC_SITE_URL to the deployment origin before building. Run the compiled discovery suite in [TESTING.md](../TESTING.md) with that same value. Check the canonical and schema URLs against the sitemap, then navigate from the sample to sign-in and verify that public metadata disappears.
